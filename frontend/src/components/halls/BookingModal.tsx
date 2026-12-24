"use client";

import React, { useState } from "react";
import { Hall, BookingCreate } from "@/types";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";

import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { messageFor } from "@/lib/errors";

export function BookingModal({ hall, onClose }: { hall: Hall; onClose: () => void }) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: "",
    startTime: "",
    endTime: "",
    notes: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const duration = Date.parse(formData.endTime + "+05:00") - Date.parse(formData.startTime + "+05:00");
  const totalPrice = duration > 0 ? duration / 3600000 * hall.price_per_hour : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await api.post("/bookings/", {
        hall_id: hall.id,
        title: formData.title.trim(),
        start_time: new Date(formData.startTime + "+05:00").toISOString(),
        end_time: new Date(formData.endTime + "+05:00").toISOString(),
        notes: formData.notes,
      } satisfies BookingCreate);
      router.push("/my-bookings");
      onClose();
    } catch (error) {
      setError(messageFor(error, "Unable to book this hall."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen onClose={() => { if (!isLoading) onClose(); }} title={`Book ${hall.name}`}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Event Title"
          required
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g. Wedding Reception"
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Start Time (PKT)"
            type="datetime-local"
            required
            value={formData.startTime}
            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
          />
          <Input
            label="End Time (PKT)"
            type="datetime-local"
            required
            value={formData.endTime}
            onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="notes" className="text-sm font-medium text-gray-700">Notes (Optional)</label>
          <textarea id="notes"
            className="w-full rounded-md border border-gray-300 p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none min-h-[100px]"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Special requirements..."
          />
        </div>

        <div className="bg-blue-50 p-4 rounded-xl flex items-center justify-between border border-blue-100">
          <div>
            <p className="text-xs text-blue-600 font-semibold uppercase tracking-wider">Estimated total</p>
            <p aria-live="polite" className="text-xl font-bold text-blue-900">{formatCurrency(totalPrice)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">{formatCurrency(Number(hall.price_per_hour))}/hr</p>
            <p className="text-xs text-gray-500">Pakistan time</p>
          </div>
        </div>

        {duration <= 0 && <p role="alert">Choose an end time after the start.</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button
          type="submit"
          className="w-full py-4 text-lg"
          isLoading={isLoading}
          disabled={totalPrice <= 0 || !formData.title.trim()}
        >
          Confirm Booking
        </Button>
      </form>
    </Modal>
  );
};
