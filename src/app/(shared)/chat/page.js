"use client";

import React, { useEffect, useState, useRef, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import NavBar from "@/app/Components/shared/NavBar";
import { useSocket, SocketProvider } from "@/app/Components/shared/SocketContext";
import { FaPaperclip, FaPaperPlane, FaSmile, FaReply, FaRegSmile, FaUsers, FaPlus, FaCheck, FaCheckDouble, FaComments } from "react-icons/fa";

function ChatClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { socket, onlineUsers, typingStatus, currentUserId } = useSocket();

  // Active peer/group ID from URL search parameter
  const peerUserId = searchParams.get("u");
  const activeGroupId = searchParams.get("g");

  // Authentication & Profile Details
  const [currentUser, setCurrentUser] = useState(null);

  // Contacts Lists
  const [friends, setFriends] = useState([]);
  const [groups, setGroups] = useState([]);

  // Selected Target
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Messages
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentType, setAttachmentType] = useState("");
  const [uploading, setUploading] = useState(false);

  // Group Creation Modal
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);

  // Replies & Reactions
  const [replyingTo, setReplyingTo] = useState(null);
  const [hoveredMessageId, setHoveredMessageId] = useState(null);

  const messagesEndRef = useRef(null);

  // Fetch profiles and initial contacts list
  const fetchInitialData = async () => {
    try {
      const resMe = await fetch("/api/me");
      if (!resMe.ok) {
        router.push("/login");
        return;
      }
      const dataMe = await resMe.json();
      setCurrentUser(dataMe);

      // Friends
      const resFriends = await fetch("/api/friends?action=list");
      const dataFriends = await resFriends.json();
      setFriends(dataFriends.friends || []);

      // Groups
      const resGroups = await fetch("/api/chat/groups");
      const dataGroups = await resGroups.json();
      setGroups(dataGroups.groups || []);
    } catch (err) {
      console.error("Fetch initial chat data failed:", err);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Set selected peer or group based on search params
  useEffect(() => {
    if (peerUserId && friends.length > 0) {
      const peer = friends.find((f) => f.id === Number(peerUserId));
      if (peer) {
        setSelectedPeer(peer);
        setSelectedGroup(null);
      }
    } else if (activeGroupId && groups.length > 0) {
      const gp = groups.find((g) => g.id === Number(activeGroupId));
      if (gp) {
        setSelectedGroup(gp);
        setSelectedPeer(null);
      }
    } else {
      setSelectedPeer(null);
      setSelectedGroup(null);
    }
  }, [peerUserId, activeGroupId, friends, groups]);

  // Fetch Message History for the selected conversation
  const fetchMessageHistory = async () => {
    if (!selectedPeer && !selectedGroup) {
      setMessages([]);
      return;
    }

    try {
      const url = selectedPeer
        ? `/api/chat/messages?userId=${selectedPeer.id}`
        : `/api/chat/messages?groupId=${selectedGroup.id}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error("Fetch message history failed:", err);
    }
  };

  useEffect(() => {
    fetchMessageHistory();
  }, [selectedPeer, selectedGroup]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

    // Mark messages as seen if we are in a direct chat
    if (selectedPeer && socket && messages.length > 0) {
      const unseenIds = messages
        .filter((m) => m.sender_id === selectedPeer.id && !m.is_seen)
        .map((m) => m.id);

      if (unseenIds.length > 0) {
        socket.emit("mark_seen", {
          messageIds: unseenIds,
          senderId: selectedPeer.id,
          readerId: currentUserId,
        });
      }
    }
  }, [messages, selectedPeer, socket]);

  // Setup WebSocket Listeners for incoming messages
  useEffect(() => {
    if (!socket) return;

    const handleReceiveDirectMessage = (msg) => {
      // If the message is from our active chat peer or ourselves, append it
      if (
        (msg.sender_id === currentUserId && msg.receiver_id === Number(peerUserId)) ||
        (msg.sender_id === Number(peerUserId) && msg.receiver_id === currentUserId)
      ) {
        setMessages((prev) => {
          // Avoid duplicate appends
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });

        // If from active peer, mark seen
        if (msg.sender_id === Number(peerUserId)) {
          socket.emit("mark_seen", {
            messageIds: [msg.id],
            senderId: Number(peerUserId),
            readerId: currentUserId,
          });
        }
      }
    };

    const handleReceiveGroupMessage = (msg) => {
      if (activeGroupId && msg.group_id === Number(activeGroupId)) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    };

    const handleMessagesSeen = ({ messageIds, readerId }) => {
      if (peerUserId && Number(readerId) === Number(peerUserId)) {
        setMessages((prev) =>
          prev.map((m) => (messageIds.includes(m.id) ? { ...m, is_seen: true } : m))
        );
      }
    };

    socket.on("receive_direct_message", handleReceiveDirectMessage);
    socket.on("receive_group_message", handleReceiveGroupMessage);
    socket.on("messages_seen", handleMessagesSeen);

    return () => {
      socket.off("receive_direct_message", handleReceiveDirectMessage);
      socket.off("receive_group_message", handleReceiveGroupMessage);
      socket.off("messages_seen", handleMessagesSeen);
    };
  }, [socket, peerUserId, activeGroupId, currentUserId]);

  // Typing logic trigger
  const [typing, setTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (!socket || !selectedPeer) return;

    if (!typing) {
      setTyping(true);
      socket.emit("typing", { senderId: currentUserId, receiverId: selectedPeer.id, isTyping: true });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
      socket.emit("typing", { senderId: currentUserId, receiverId: selectedPeer.id, isTyping: false });
    }, 2000);
  };

  // Upload attachment file
  const handleAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setAttachmentUrl(data.url);
        setAttachmentType(file.type.startsWith("image/") ? "image" : "file");
      } else {
        alert(data.message || "Upload failed");
      }
    } catch (err) {
      console.error(err);
      alert("Error uploading file.");
    } finally {
      setUploading(false);
    }
  };

  // Send Message
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() && !attachmentUrl) return;

    if (!socket) {
      alert("Chat socket not connected.");
      return;
    }

    const payload = {
      senderId: currentUserId,
      content: inputText.trim(),
      imageUrl: attachmentType === "image" ? attachmentUrl : null,
      fileUrl: attachmentType === "file" ? attachmentUrl : null,
      parentMessageId: replyingTo?.id || null,
    };

    if (selectedPeer) {
      socket.emit("send_direct_message", { ...payload, receiverId: selectedPeer.id });
      // Stop typing status instantly on send
      if (typing) {
        setTyping(false);
        socket.emit("typing", { senderId: currentUserId, receiverId: selectedPeer.id, isTyping: false });
      }
    } else if (selectedGroup) {
      socket.emit("send_group_message", { ...payload, groupId: selectedGroup.id });
    }

    setInputText("");
    setAttachmentUrl("");
    setAttachmentType("");
    setReplyingTo(null);
  };

  // Group creation handler
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) {
      alert("Group name is required");
      return;
    }

    try {
      const res = await fetch("/api/chat/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroupName.trim(),
          memberIds: selectedMembers,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setNewGroupName("");
        setSelectedMembers([]);
        setShowGroupModal(false);
        fetchInitialData();
        router.push(`/chat?g=${data.group.id}`);
      } else {
        alert(data.message || "Failed to create group");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleMemberSelection = (friendId) => {
    setSelectedMembers((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  // Map messages to include replies details
  const messageMap = useMemo(() => {
    const map = {};
    messages.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [messages]);

  const activePeerIsOnline = selectedPeer && onlineUsers.includes(selectedPeer.id);
  const activePeerIsTyping = selectedPeer && typingStatus[selectedPeer.id];

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col text-white pb-6">
      <NavBar user={currentUser} />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 mt-24 flex gap-4 h-[calc(100vh-120px)]">
        {/* Left Side: Active Chats */}
        <div className="w-80 flex flex-col glass rounded-3xl overflow-hidden bg-slate-950/40">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gradient">Messages</h2>
            <button
              onClick={() => setShowGroupModal(true)}
              title="Create Group"
              className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500 hover:text-slate-950 transition"
            >
              <FaPlus className="text-xs" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {/* Friends / Private Chats */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-3 py-2">Private Chats</p>
              {friends.length === 0 ? (
                <p className="text-xs text-slate-500 px-3 italic">Add friends to start chatting.</p>
              ) : (
                friends.map((f) => {
                  const isSelected = selectedPeer && selectedPeer.id === f.id;
                  const isOnline = onlineUsers.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      onClick={() => router.push(`/chat?u=${f.id}`)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl transition text-left ${
                        isSelected ? "bg-cyan-500/10 border border-cyan-500/20" : "hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <div className="relative">
                        {f.profile_image ? (
                          <img
                            src={f.profile_image}
                            alt={f.name}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-sm">
                            {f.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        {isOnline && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-[#050816]"></span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-white truncate">{f.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {typingStatus[f.id] ? (
                            <span className="text-cyan-400 italic">typing...</span>
                          ) : (
                            f.email
                          )}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Groups */}
            <div className="pt-4 border-t border-white/5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-3 py-2">Groups</p>
              {groups.length === 0 ? (
                <p className="text-xs text-slate-500 px-3 italic">No groups joined yet.</p>
              ) : (
                groups.map((g) => {
                  const isSelected = selectedGroup && selectedGroup.id === g.id;
                  return (
                    <button
                      key={g.id}
                      onClick={() => router.push(`/chat?g=${g.id}`)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl transition text-left ${
                        isSelected ? "bg-cyan-500/10 border border-cyan-500/20" : "hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      {g.image_url ? (
                        <img
                          src={g.image_url}
                          alt={g.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-indigo-950 flex items-center justify-center text-slate-300 font-bold">
                          <FaUsers />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-white truncate">{g.name}</p>
                        <p className="text-xs text-slate-500 truncate">Group</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Conversation Frame */}
        <div className="flex-1 flex flex-col glass rounded-3xl overflow-hidden bg-slate-950/20">
          {!selectedPeer && !selectedGroup ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <FaComments className="text-5xl mb-4 text-slate-700 animate-float" />
              <p className="text-lg font-medium text-slate-400">Your Conversations</p>
              <p className="text-sm max-w-sm mt-1">Select a friend or join a group chat from the sidebar to begin messaging in real time.</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
                <div className="flex items-center gap-3">
                  {selectedPeer ? (
                    <>
                      {selectedPeer.profile_image ? (
                        <img
                          src={selectedPeer.profile_image}
                          alt={selectedPeer.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center font-bold">
                          {selectedPeer.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-white leading-tight">{selectedPeer.name}</h3>
                        <p className="text-xs text-slate-400">
                          {activePeerIsTyping ? (
                            <span className="text-cyan-400 font-medium">typing...</span>
                          ) : activePeerIsOnline ? (
                            <span className="text-emerald-400 font-medium">Online</span>
                          ) : (
                            <span className="text-slate-500">Offline</span>
                          )}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      {selectedGroup.image_url ? (
                        <img
                          src={selectedGroup.image_url}
                          alt={selectedGroup.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-indigo-950 flex items-center justify-center text-slate-300 font-bold">
                          <FaUsers />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-white">{selectedGroup.name}</h3>
                        <p className="text-xs text-slate-500">Group Room</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0a0a0f]/40">
                {messages.map((m) => {
                  const isOwnMessage = m.sender_id === currentUserId;
                  const parentMsg = m.parent_message_id ? messageMap[m.parent_message_id] : null;

                  return (
                    <div
                      key={m.id}
                      onMouseEnter={() => setHoveredMessageId(m.id)}
                      onMouseLeave={() => setHoveredMessageId(null)}
                      className={`flex flex-col max-w-[70%] relative group ${
                        isOwnMessage ? "ml-auto items-end" : "mr-auto items-start"
                      }`}
                    >
                      {/* Sender Name in group */}
                      {selectedGroup && !isOwnMessage && (
                        <p className="text-xxs text-slate-400 mb-1 ml-2 font-medium">{m.sender_name}</p>
                      )}

                      {/* Replying to badge */}
                      {parentMsg && (
                        <div className="bg-slate-900/60 border border-white/5 text-xxs p-2 rounded-t-xl text-slate-300 truncate max-w-full mb-[-4px]">
                          <span className="text-cyan-400 font-semibold">Replying:</span> {parentMsg.content || "Media"}
                        </div>
                      )}

                      {/* Bubble */}
                      <div
                        className={`p-3.5 rounded-2xl ${
                          isOwnMessage
                            ? "bg-cyan-600 text-white rounded-tr-none"
                            : "bg-slate-800 text-white rounded-tl-none"
                        } shadow-md`}
                      >
                        {/* If text exists */}
                        {m.content && <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>}

                        {/* If image attachment exists */}
                        {m.image_url && (
                          <img
                            src={m.image_url}
                            alt="Attachment"
                            className="mt-2 rounded-lg max-h-60 w-full object-cover border border-white/10"
                          />
                        )}

                        {/* If file attachment exists */}
                        {m.file_url && (
                          <div className="mt-2 flex items-center gap-2 bg-slate-950/30 p-2 rounded-xl border border-white/5">
                            <FaPaperclip className="text-slate-300 text-xs" />
                            <a
                              href={m.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-cyan-300 hover:underline truncate max-w-48"
                            >
                              Download File
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Footer Info (Timestamp & seen indicator) */}
                      <div className="flex items-center gap-1.5 mt-1 px-1">
                        <span className="text-[10px] text-slate-500">
                          {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {isOwnMessage && selectedPeer && (
                          m.is_seen ? (
                            <FaCheckDouble className="text-cyan-400 text-xxs" title="Seen" />
                          ) : (
                            <FaCheck className="text-slate-600 text-xxs" title="Delivered" />
                          )
                        )}
                      </div>

                      {/* Floating actions (Reply button) */}
                      {hoveredMessageId === m.id && (
                        <button
                          onClick={() => setReplyingTo(m)}
                          className={`absolute top-2.5 p-1.5 rounded-full bg-slate-900 border border-white/10 hover:bg-slate-800 transition ${
                            isOwnMessage ? "left-[-40px]" : "right-[-40px]"
                          }`}
                          title="Reply"
                        >
                          <FaReply className="text-slate-300 text-xs" />
                        </button>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Footer */}
              <div className="p-4 border-t border-white/10 bg-slate-950/40">
                {/* Replying Status Box */}
                {replyingTo && (
                  <div className="flex items-center justify-between bg-slate-900/60 p-2 px-3 rounded-xl border border-white/10 mb-3 text-xs">
                    <div className="truncate">
                      <span className="text-cyan-400 font-semibold">Replying to:</span> {replyingTo.content || "Media"}
                    </div>
                    <button
                      onClick={() => setReplyingTo(null)}
                      className="text-xxs text-red-400 hover:underline font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Attachment Preview */}
                {attachmentUrl && (
                  <div className="flex items-center justify-between bg-slate-900/60 p-2 px-3 rounded-xl border border-white/10 mb-3 text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-emerald-400 font-semibold">Attached:</span>
                      <span className="truncate max-w-xs">{attachmentUrl}</span>
                    </div>
                    <button
                      onClick={() => {
                        setAttachmentUrl("");
                        setAttachmentType("");
                      }}
                      className="text-xxs text-red-400 hover:underline font-bold"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                  {/* File Selector */}
                  <label className="cursor-pointer p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-slate-300">
                    <FaPaperclip className="text-sm" />
                    <input
                      type="file"
                      onChange={handleAttachment}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>

                  {/* Input field */}
                  <input
                    type="text"
                    placeholder={uploading ? "Uploading file..." : "Type your message..."}
                    value={inputText}
                    onChange={handleInputChange}
                    disabled={uploading}
                    className="input-field flex-1"
                  />

                  {/* Send Button */}
                  <button
                    type="submit"
                    disabled={uploading || (!inputText.trim() && !attachmentUrl)}
                    className="p-3 rounded-xl bg-cyan-500 text-slate-950 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition font-bold"
                  >
                    <FaPaperPlane className="text-sm" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Group Creation Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="glass rounded-3xl p-6 max-w-sm w-full bg-[#0a0a0f] border border-white/15 animate-scale-in">
            <h3 className="text-xl font-bold mb-4 text-gradient">Create Group</h3>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Group Name</label>
                <input
                  type="text"
                  placeholder="Scout Troop 1"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-2">Select Members</label>
                <div className="max-h-40 overflow-y-auto space-y-1.5 border border-white/10 rounded-xl p-2 bg-slate-950/40">
                  {friends.map((f) => {
                    const isSelected = selectedMembers.includes(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleToggleMemberSelection(f.id)}
                        className={`w-full flex items-center justify-between p-2 rounded-xl text-left text-xs transition ${
                          isSelected ? "bg-cyan-500/10 text-white font-semibold" : "hover:bg-white/5 text-slate-300"
                        }`}
                      >
                        <span>{f.name}</span>
                        {isSelected && <span className="h-2 w-2 rounded-full bg-cyan-400"></span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowGroupModal(false);
                    setNewGroupName("");
                    setSelectedMembers([]);
                  }}
                  className="flex-1 py-2 rounded-xl border border-white/15 text-sm hover:bg-white/5 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:brightness-110 transition text-sm"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <SocketProvider>
      <Suspense fallback={<p className="text-center text-white mt-12">Loading Chat Interface...</p>}>
        <ChatClient />
      </Suspense>
    </SocketProvider>
  );
}
