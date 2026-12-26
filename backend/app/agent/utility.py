from ..config import settings
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import smtplib
from html import escape
import ssl


EMAIL_SENDER = settings.EMAIL_SENDER
EMAIL_PASSWORD = settings.EMAIL_PASSWORD
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587


def _send_confirmation_email(
    to_email: str,
    customer_name: str,
    booking_id: str,
    hall_name: str,
    event_date: str,
    event_type: str,
    guests: int | None,
) -> str:
    """Send HTML confirmation email via Gmail SMTP."""
    if not EMAIL_SENDER or not EMAIL_PASSWORD:
        return "disabled"
    html_body = f"""
    <html><body style="font-family:Arial,sans-serif;color:#333;max-width:600px;margin:auto">
      <div style="background:#2c3e50;padding:20px;text-align:center">
        <h1 style="color:#fff;margin:0">🎉 Booking Confirmed!</h1>
      </div>
      <div style="padding:30px;background:#f9f9f9">
        <p>Dear <strong>{escape(customer_name)}</strong>,</p>
        <p>Your hall booking has been successfully confirmed. Here are your details:</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0">
          <tr style="background:#ecf0f1">
            <td style="padding:10px;border:1px solid #ddd"><strong>Booking ID</strong></td>
            <td style="padding:10px;border:1px solid #ddd">{booking_id}</td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #ddd"><strong>Hall Name</strong></td>
            <td style="padding:10px;border:1px solid #ddd">{escape(hall_name)}</td>
          </tr>
          <tr style="background:#ecf0f1">
            <td style="padding:10px;border:1px solid #ddd"><strong>Event Type</strong></td>
            <td style="padding:10px;border:1px solid #ddd">{escape(event_type)}</td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #ddd"><strong>Event Date</strong></td>
            <td style="padding:10px;border:1px solid #ddd">{event_date}</td>
          </tr>
          <tr style="background:#ecf0f1">
            <td style="padding:10px;border:1px solid #ddd"><strong>Guests</strong></td>
            <td style="padding:10px;border:1px solid #ddd"> {guests or "Unspecified"}</td>
          </tr>
        </table>
        <p>Thank you for booking with us. Please contact us if you need any changes.</p>
        <p style="color:#888;font-size:12px">ShaadiHall.com — Lahore's Premier Booking Platform</p>
      </div>
    </body></html>
    """

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"✅ Booking Confirmed — {escape(hall_name)} on {event_date} [{booking_id}]"
        msg["From"]    = EMAIL_SENDER
        msg["To"]      = to_email
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.ehlo()
            server.starttls(context=ssl.create_default_context())
            server.login(EMAIL_SENDER, EMAIL_PASSWORD)
            server.sendmail(EMAIL_SENDER, to_email, msg.as_string())

        return "sent"
    except (OSError, smtplib.SMTPException):
        return "failed"

