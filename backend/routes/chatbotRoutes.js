const express = require("express");
const mongoose = require("mongoose");
const ChatMessage = require("../models/ChatMessage");
const { store, createId } = require("../data/memoryStore");

const router = express.Router();
const isMongoReady = () => mongoose.connection.readyState === 1;

function buildReply(message) {
  const text = message.toLowerCase();
  if (text.includes("ticket")) return "You can track your ticket from the My Tickets section after submitting it.";
  if (text.includes("warranty")) return "Please keep your purchase date and model number ready for warranty support.";
  if (text.includes("service")) return "Check the service center section for available hubs and support coverage.";
  return "Thanks for your message. Our support assistant has logged it and shared the best next step available.";
}

router.get("/history", (_req, res) => {
  if (!isMongoReady()) {
    return res.json(store.chats);
  }

  ChatMessage.find().sort({ createdAt: 1 }).then((messages) => {
    res.json(messages.map((message) => message.toJSON()));
  }).catch((error) => {
    res.status(500).json({ error: error.message });
  });
});

router.post("/", (req, res) => {
  const userMessage = req.body.message?.trim();
  if (!userMessage) {
    return res.status(400).json({ error: "Message is required" });
  }

  const chat = {
    id: createId("chat"),
    userMessage,
    botReply: buildReply(userMessage),
    createdAt: new Date().toISOString(),
  };

  if (!isMongoReady()) {
    store.chats.push(chat);
    return res.status(201).json(chat);
  }

  return ChatMessage.create({
    userMessage: chat.userMessage,
    botReply: chat.botReply,
  }).then((created) => res.status(201).json(created.toJSON()))
    .catch((error) => res.status(400).json({ error: error.message }));
});

module.exports = router;
