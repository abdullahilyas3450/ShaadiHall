"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ChatMessage } from "./ChatMessage";
import { useChat } from "@/hooks/useChat";

export const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, selectHall, decide, isLoading } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const msg = input;
    setInput("");
    await sendMessage(msg);
  };

  return (
    <div className="md:fixed md:bottom-4 md:right-4 z-40 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div onKeyDown={e => { if (e.key === "Escape") setIsOpen(false); }}
            initial={{ opacity: 0, scale: 0.9, y: 20, transformOrigin: "bottom right" }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed top-16 right-3 md:top-auto md:right-4 md:bottom-22 w-[min(400px,calc(100vw-1.5rem))] h-[min(600px,calc(100dvh-6rem))] md:max-h-[calc(100dvh-7rem)] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-blue-600 p-4 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Booking Assistant</h3>
                  <p className="text-xs text-blue-100">English · اردو · Roman Urdu</p>
                </div>
              </div>
              <button aria-label="Close chat" onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Messages */}
            <div role="log" ref={scrollRef} className="flex-1 overflow-y-auto p-4 bg-gray-50/50">
              {messages.length === 0 && (
                <div className="min-h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
                  <div className="bg-blue-100 p-4 rounded-full">
                    <MessageSquare className="h-8 w-8 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">How can I help you today?</p>
                    <p className="text-sm text-gray-500 mt-1">Ask me about available halls, pricing, or your bookings.</p>
                    <Button size="sm" variant="outline" className="mt-3" onClick={() => sendMessage("My bookings")}>My bookings</Button>
                  </div>
                </div>
              )}
              {messages.map((m, i) => (
                <ChatMessage key={i} message={m} onSelectHall={selectHall}
                  onDecision={i === messages.length - 1 && !isLoading ? decide : undefined}
                  onCancel={(id) => sendMessage("Cancel booking " + id)} />
              ))}
              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-white px-4 py-3 rounded-2xl shadow-sm border border-gray-100 rounded-tl-none flex space-x-1">
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce"></span>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="p-4 border-t bg-white">
              <div className="relative">
                <input
                  autoFocus type="text" dir="auto" aria-label="Message"
                  maxLength={4000} value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message..."
                  className="w-full bg-gray-100 border-none rounded-xl py-3 pl-4 pr-12 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                />
                <button
                  type="submit" aria-label="Send message"
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:bg-gray-400 transition-colors"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <Button
        size="icon" aria-expanded={isOpen} aria-label="Booking assistant"
        onClick={() => setIsOpen(!isOpen)}
        className="h-9 w-9 md:h-14 md:w-14 rounded-full md:shadow-2xl text-white transition-transform hover:scale-110 active:scale-95"
      >
        {isOpen ? <X className="h-5 w-5 md:h-6 md:w-6" /> : <MessageSquare className="h-5 w-5 md:h-6 md:w-6" />}
      </Button>
    </div>
  );
};
