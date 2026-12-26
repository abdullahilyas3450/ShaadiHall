import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";

const { QA_PASSWORD, QA_EXPIRED, QA_SOCKET } = process.env;
assert(QA_PASSWORD && QA_EXPIRED && QA_SOCKET, "Run backend/check_browser.py");
const baseURL = "http://127.0.0.1:13000";
const api = process.env.QA_EXPORT === "1" ? baseURL + "/api" : "http://127.0.0.1:18000";
const browser = await chromium.launch({ channel: "chrome" });
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function account(name, register = false) {
  const page = await browser.newPage({ baseURL, viewport: { width: register ? 375 : 1366, height: 900 } });
  page.setDefaultTimeout(10000);
  await page.route("**/*", route => {
    const origin = new URL(route.request().url()).origin;
    return [baseURL, api].includes(origin) ? route.continue() : route.abort();
  });
  page.on("websocket", socket => assert.equal(new URL(socket.url()).search, ""));
  await page.goto(register ? "/register" : "/login");
  if (register) await page.getByLabel("Full Name").fill("Demo Guest");
  await page.getByLabel("Email Address").fill(name + "@example.com");
  await page.getByLabel("Password").fill(QA_PASSWORD);
  await page.locator('form button[type=submit]').click();
  await page.waitForURL(name === "admin" ? "/admin/dashboard" : "/halls");
  return page;
}
async function headers(page) {
  return { Authorization: "Bearer " + await page.evaluate(() => localStorage.getItem("access_token")) };
}
async function reserve(page, status) {
  await page.goto("/halls");
  await page.getByLabel("Venue or area").fill("Al-Hamra Event Hall");
  await button(page, "Book now").click();
  await page.getByLabel("Event Title").fill("Demo Reception");
  await page.getByLabel("Start Time (PKT)").fill("2040-06-15T18:00");
  await page.getByLabel("End Time (PKT)").fill("2040-06-15T20:30");
  const result = page.waitForResponse(r => r.url() === api + "/bookings/" && r.request().method() === "POST");
  await button(page, "Confirm Booking").click();
  const response = await result;
  assert.equal(response.status(), status);
  return response.json();
}

try {
  const admin = await account("admin");
  await admin.getByText("Connected", { exact: true }).waitFor();
  if (process.env.QA_EXPORT === "1") {
    assert.equal((await admin.request.get(api + "/health")).status(), 200);
    await admin.getByText(/Demo only/).waitFor();
    assert.equal((await admin.request.get(baseURL + "/.env")).status(), 404);
  }
  const guest = await account("guest", true);
  await guest.getByLabel("Venue or area").fill("Al-Hamra Event Hall");
  await guest.getByRole("link", { name: "Al-Hamra Event Hall" }).click();
  await button(guest, "Choose a time").waitFor();
  await guest.reload();
  await button(guest, "Choose a time").waitFor();
  await guest.evaluate(token => localStorage.setItem("access_token", token), QA_EXPIRED);
  const refresh = guest.waitForResponse(r => r.url().endsWith("/auth/refresh") && r.status() === 200);
  await guest.reload();
  await refresh;
  const booking = await reserve(guest, 200);
  assert.equal(Number(booking.total_price), 21250);
  assert.equal(Date.parse(booking.start_time), Date.parse("2040-06-15T13:00Z"));
  await guest.waitForURL("/my-bookings");
  await admin.getByText("Demo Reception", { exact: true }).first().waitFor();
  console.log("Registration, token refresh, PKT pricing and live feed passed");

  const venue = await account("venue");
  await venue.getByRole("link", { name: "Schedule" }).click();
  await venue.getByText("Jun 15, 2040").waitFor();
  const schedule = api + "/contractor/schedule";
  const options = { headers: await headers(venue) };
  const readSchedule = async () => (await venue.request.get(schedule, options)).json();
  assert.deepEqual(await readSchedule(), { venue: "Al-Hamra Event Hall", slots: [{
    start_time: booking.start_time, end_time: booking.end_time, status: "confirmed",
  }] });
  assert.equal((await guest.request.get(schedule, { headers: await headers(guest) })).status(), 403);
  assert.equal((await venue.request.get(api + "/admin/bookings", options)).status(), 403);
  assert.equal((await venue.request.patch(api + "/halls/" + booking.hall_id, { ...options, data: { capacity: 1 } })).status(), 403);
  assert.equal((await venue.request.patch(api + "/bookings/" + booking.id + "/cancel", options)).status(), 404);
  await reserve(venue, 409);
  await venue.getByText(/already booked/).waitFor();
  console.log("Scoped contractor access, ownership and booking conflict passed");

  await guest.goto("/chat");
  await guest.getByLabel("Message", { exact: true }).fill("My bookings");
  await button(guest, "Send message").click();
  for (const expired of [true, false]) {
    await button(guest, "Review cancellation").click();
    const confirm = button(guest, "Confirm cancellation");
    await confirm.waitFor();
    if (expired) execFileSync("psql", ["-h", QA_SOCKET, "-d", "postgres", "-c",
      "UPDATE chat_reviews SET expires_at = now() - interval '1 minute'"]);
    const result = guest.waitForResponse(r => r.url().endsWith("/chat/decision") && r.request().method() === "POST");
    await confirm.click();
    const response = await result;
    assert.equal(response.status(), expired ? 409 : 200);
    if (!expired) {
      const replay = await guest.request.post(response.url(), {
        headers: await headers(guest), data: response.request().postDataJSON(),
      });
      assert.equal(replay.status(), 409);
    }
  }
  assert.deepEqual((await readSchedule()).slots, []);
  for (const [message, expected] of [["hello", /unavailable/i], ["سلام", /دستیاب/], ["mujhe hall chahiye", /dastiyab nahi/i]]) {
    const result = await guest.request.post(api + "/chat/", {
      headers: await headers(guest), data: { message },
    });
    assert.match((await result.json()).message, expected);
  }
  console.log("Chat cancellation, expiry, replay and multilingual fallback passed");
  await admin.goto("/admin/halls");
  await button(admin, "Edit Al-Hamra Event Hall").click();
  await admin.getByLabel("Hall Name").fill("Updated Demo Hall");
  await button(admin, "Save Changes").click();
  await button(admin, "Edit Updated Demo Hall").waitFor();
  assert.equal((await readSchedule()).venue, "Updated Demo Hall");
  console.log("Admin edit persisted");
} finally {
  await browser.close();
}
