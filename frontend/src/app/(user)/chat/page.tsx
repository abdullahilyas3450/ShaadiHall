"use client";

import React, { useRef, useEffect, useState } from "react";
import { useChat } from "@/hooks/useChat";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { Send, Bot, MessageSquare, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function FullChatPage() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, selectHall, decide, isLoading } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const msg = input;
    setInput("");
    await sendMessage(msg);
  };

  const quickPrompts = [
    "I want to book a wedding hall",
    "Show halls in DHA for 200 guests",
    "My bookings",
    "I need a venue under 50,000 PKR",
  ];

  return (
    <div className="h-[calc(100dvh-148px)] flex flex-col bg-white rounded-3xl shadow-sm overflow-hidden border border-gray-100">
      <div className="flex-1 flex flex-col min-h-0">
        {/* Chat Header */}
        <div className="px-4 py-3 border-b flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center space-x-4">
            <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-100">
              <Bot className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-gray-900">
                AI Event Assistant
              </h1>
              <div className="flex items-center">
                <span className="flex h-2 w-2 rounded-full bg-green-500 mr-2"></span>
                <span className="text-xs text-gray-500 font-medium">
                  English · اردو · Roman Urdu
                </span>
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center space-x-2 text-gray-400">
            <Info className="h-4 w-4" />
            <span className="text-xs font-medium">
              Powered by AI
            </span>
          </div>
        </div>

        {/* Message Container */}
        <div
          role="log" ref={scrollRef}
          className="flex-1 overflow-y-auto p-3 md:p-6 space-y-1 scroll-smooth bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px]"
        >
          {messages.length === 0 && (
            <div className="min-h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-6">
              <div className="bg-blue-100 p-6 rounded-full">
                <MessageSquare className="h-12 w-12 text-blue-600" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-gray-900">
                  Start a Conversation
                </h3>
                <p className="text-gray-500">
                  Tell me about your event and I’ll find the perfect hall for
                  you. I can search venues, check availability, and handle your
                  booking!
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full">
                {quickPrompts.map((hint) => (
                  <button
                    key={hint}
                    onClick={() => {
                      if (hint === "My bookings") void sendMessage(hint);
                      else setInput(hint);
                    }}
                    className="p-3.5 bg-white border border-gray-100 rounded-2xl text-sm font-medium text-gray-700 hover:border-blue-600 hover:text-blue-600 transition-all text-left shadow-sm"
                  >
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <ChatMessage key={i} message={m} onSelectHall={selectHall}
                  onDecision={i === messages.length - 1 && !isLoading ? decide : undefined}
                  onCancel={(id) => sendMessage("Cancel booking " + id)} />
          ))}
          {isLoading && (
            <div className="flex justify-start items-center space-x-4 mb-4">
              <div className="h-9 w-9 rounded-full bg-gray-200 flex items-center justify-center">
                <Bot className="h-5 w-5 text-gray-600" />
              </div>
              <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-gray-100 rounded-tl-none flex space-x-1.5">
                <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}
        </div>

        {/* Typing Area */}
        <div className="p-3 md:p-6 border-t bg-gray-50/30">
          <form
            onSubmit={handleSubmit}
            className="max-w-4xl mx-auto relative group"
          >
            <div className="relative flex items-center shadow-sm rounded-2xl overflow-hidden ring-1 ring-gray-200 focus-within:ring-2 focus-within:ring-blue-600 transition-all duration-300">
              <input
                type="text" dir="auto" aria-label="Message"
                maxLength={4000} value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tell me about your event..."
                className="w-full bg-white border-none py-4 pl-4 pr-16 text-base focus:outline-none placeholder:text-gray-400"
                disabled={isLoading}
              />
              <div className="absolute right-3 flex items-center">
                <Button
                  type="submit" aria-label="Send message"
                  disabled={!input.trim() || isLoading}
                  className="h-10 w-10 rounded-xl"
                  size="icon"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <p className="hidden md:block mt-3 text-center text-xs text-gray-400">
              Press Enter to send · I can search halls, check availability &
              complete your booking
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
