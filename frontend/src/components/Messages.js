import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import SearchIcon from '@mui/icons-material/Search';
import SendIcon from '@mui/icons-material/Send';

const API_URL = 'http://localhost:5000/api';

const surfaceSx = {
  borderRadius: 2,
  border: '1px solid #e4eaf0',
  bgcolor: '#fff',
  boxShadow: '0 18px 45px rgba(23, 33, 43, 0.07)',
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 1.3,
    bgcolor: '#fff',
    '& fieldset': { borderColor: '#d8e1e9' },
    '&:hover fieldset': { borderColor: '#b6c4cf' },
    '&.Mui-focused fieldset': { borderColor: '#e53935', borderWidth: 1.5 },
  },
};

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

function getUserId(user) {
  return user?._id || user?.id || '';
}

function getOtherUser(chat, currentUserId) {
  const clientId = chat.client?._id || chat.client;
  const trainerId = chat.trainer?._id || chat.trainer;
  if (String(clientId) === String(currentUserId)) return chat.trainer;
  if (String(trainerId) === String(currentUserId)) return chat.client;
  return chat.trainer || chat.client;
}

function isOwnMessage(message, currentUserId) {
  const senderId = message.senderId || message.sender?._id || message.sender?.id || message.sender;
  return String(senderId || '') === String(currentUserId || '');
}

function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function getApiError(err, fallback) {
  if (err.response?.data?.msg) return err.response.data.msg;
  if (err.response?.data?.error) return err.response.data.error;
  if (err.request) return 'Cannot reach the backend server at http://localhost:5000.';
  return fallback;
}

function EmptyState({ title, body }) {
  return (
    <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3 }}>
      <Paper elevation={0} sx={{ maxWidth: 460, textAlign: 'center', p: { xs: 3, md: 4 }, borderRadius: 2, border: '1px solid #e4eaf0', bgcolor: '#fff' }}>
        <Box sx={{ width: 64, height: 64, mx: 'auto', mb: 1.6, borderRadius: 2, bgcolor: '#fff1f1', color: '#e53935', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 34 }} />
        </Box>
        <Typography sx={{ fontWeight: 950, color: '#17212b', fontSize: 22, mb: 0.7 }}>
          {title}
        </Typography>
        <Typography sx={{ color: '#657483', lineHeight: 1.7 }}>
          {body}
        </Typography>
      </Paper>
    </Box>
  );
}

const Messages = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messagesByChat, setMessagesByChat] = useState({});
  const [selectedChatId, setSelectedChatId] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tempTrainerName, setTempTrainerName] = useState('');
  const pendingTrainerId = location.state?.trainerId || '';
  const pendingTrainerName = location.state?.trainerName || '';

  const currentUserId = getUserId(currentUser);
  const referrer = location.state?.from || (currentUser?.role === 'trainer' ? '/trainer-dashboard' : '/trainers');

  useEffect(() => {
    const fetchMessages = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const headers = { 'x-auth-token': token };

      try {
        setLoading(true);
        setError('');

        const [userRes, chatsRes] = await Promise.all([
          axios.get(`${API_URL}/auth/me`, { headers }),
          axios.get(`${API_URL}/chats`, { headers }),
        ]);

        const user = userRes.data;
        const userId = getUserId(user);
        let chats = Array.isArray(chatsRes.data) ? chatsRes.data : [];
        let bootstrappedChatId = '';

        // If we came from "DM trainer" with trainerId, make sure a chat exists.
        if (!conversationId && pendingTrainerId) {
          try {
            const bootstrapRes = await axios.post(
              `${API_URL}/chats`,
              { trainerId: pendingTrainerId },
              { headers }
            );
            const bootstrapChat = bootstrapRes.data;
            if (bootstrapChat?._id) {
              bootstrappedChatId = bootstrapChat._id;
              const exists = chats.some((chat) => String(chat._id) === String(bootstrapChat._id));
              if (!exists) chats = [bootstrapChat, ...chats];
            }
          } catch (bootstrapErr) {
            setError(getApiError(bootstrapErr, 'Failed to start chat with this trainer.'));
          }
        }

        const pairs = await Promise.all(chats.map(async (chat) => {
          try {
            const messagesRes = await axios.get(`${API_URL}/chats/${chat._id}/messages`, { headers });
            const messages = messagesRes.data?.messages || messagesRes.data || [];
            const otherUser = messagesRes.data?.otherUser || getOtherUser(chat, userId);
            const lastMessage = messages[messages.length - 1];

            return {
              conversation: {
                _id: chat._id,
                client: chat.client,
                trainer: chat.trainer,
                otherUser,
                otherName: otherUser?.name || 'Conversation',
                otherAvatar: otherUser?.profilePicture || '',
                lastMessage: lastMessage?.message || 'No messages yet',
                lastMessageDate: lastMessage?.createdAt || chat.createdAt,
                messageCount: messages.length,
              },
              messages,
            };
          } catch (err) {
            const otherUser = getOtherUser(chat, userId);
            return {
              conversation: {
                _id: chat._id,
                client: chat.client,
                trainer: chat.trainer,
                otherUser,
                otherName: otherUser?.name || 'Conversation',
                otherAvatar: otherUser?.profilePicture || '',
                lastMessage: 'Unable to load messages',
                lastMessageDate: chat.createdAt,
                messageCount: 0,
              },
              messages: [],
            };
          }
        }));

        const formatted = pairs
          .map((item) => item.conversation)
          .sort((a, b) => new Date(b.lastMessageDate) - new Date(a.lastMessageDate));
        const messageMap = pairs.reduce((acc, item) => {
          acc[item.conversation._id] = item.messages;
          return acc;
        }, {});

        const requestedId = conversationId && conversationId !== 'undefined' ? conversationId : '';
        const targetChatId = requestedId || bootstrappedChatId;
        const requestedConversation = requestedId
          ? formatted.find((conversation) => conversation._id === targetChatId)
          : null;

        setCurrentUser(user);
        setConversations(formatted);
        setMessagesByChat(messageMap);
        setSelectedChatId(requestedConversation?._id || targetChatId || formatted[0]?._id || '');
      } catch (err) {
        setError(getApiError(err, 'Failed to load messages.'));
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [conversationId, navigate, pendingTrainerId]);

  // Handle trainer name from location state (when coming from DM Trainer)
  useEffect(() => {
    if (pendingTrainerName) {
      setTempTrainerName(pendingTrainerName);
    }
  }, [pendingTrainerName]);

  const selectedConversation = useMemo(
    () => {
      const conversation = conversations.find((conversation) => conversation._id === selectedChatId) || null;
      // If no conversation found but we have a temp trainer name, return a placeholder
      if (!conversation && tempTrainerName) {
        return {
          _id: '',
          otherName: tempTrainerName,
          otherAvatar: '',
          messageCount: 0
        };
      }
      return conversation;
    },
    [conversations, selectedChatId, tempTrainerName]
  );

  const filteredConversations = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) => conversation.otherName.toLowerCase().includes(term));
  }, [conversations, searchTerm]);

  const selectedMessages = selectedChatId ? (messagesByChat[selectedChatId] || []) : [];

  const handleBack = () => {
    navigate(referrer);
  };

  const handleSelectConversation = (conversation) => {
    setSelectedChatId(conversation._id);
    navigate(`/messages/${conversation._id}`, { state: { from: referrer } });
  };

  const updateConversationPreview = (chatId, text, createdAt) => {
    setConversations((prev) => (
      prev
        .map((conversation) => (
          conversation._id === chatId
            ? {
              ...conversation,
              lastMessage: text,
              lastMessageDate: createdAt,
              messageCount: conversation.messageCount + 1,
            }
            : conversation
        ))
        .sort((a, b) => new Date(b.lastMessageDate) - new Date(a.lastMessageDate))
    ));
  };

  const sendMessage = async () => {
    const text = messageDraft.trim();
    if (!text || !selectedChatId) return;

    const tempId = `temp-${Date.now()}`;
    const createdAt = new Date().toISOString();
    const optimisticMessage = {
      _id: tempId,
      sender: currentUser,
      senderId: currentUserId,
      message: text,
      createdAt,
    };

    setMessageDraft('');
    setMessagesByChat((prev) => ({
      ...prev,
      [selectedChatId]: [...(prev[selectedChatId] || []), optimisticMessage],
    }));
    updateConversationPreview(selectedChatId, text, createdAt);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/chats/${selectedChatId}/messages`,
        { message: text },
        { headers: { 'x-auth-token': token } }
      );

      setMessagesByChat((prev) => ({
        ...prev,
        [selectedChatId]: (prev[selectedChatId] || []).map((message) => (
          message._id === tempId ? response.data : message
        )),
      }));
    } catch (err) {
      setMessagesByChat((prev) => ({
        ...prev,
        [selectedChatId]: (prev[selectedChatId] || []).filter((message) => message._id !== tempId),
      }));
      setError(getApiError(err, 'Failed to send message.'));
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f3f6f8', px: { xs: 1.4, md: 3 }, py: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent="space-between"
        sx={{ maxWidth: 1520, mx: 'auto', mb: 2.5 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <IconButton
            onClick={handleBack}
            sx={{ width: 46, height: 46, borderRadius: 1.4, bgcolor: '#fff', border: '1px solid #d7e0e8', '&:hover': { bgcolor: '#fff5f5', borderColor: '#e53935' } }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Box>
            <Typography sx={{ color: '#e53935', fontWeight: 950, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.9 }}>
              Messages
            </Typography>
            <Typography variant="h4" sx={{ color: '#111a24', fontWeight: 950, lineHeight: 1.1 }}>
              Your conversations
            </Typography>
          </Box>
        </Stack>
      </Stack>

      <Paper elevation={0} sx={{ ...surfaceSx, maxWidth: 1520, mx: 'auto', overflow: 'hidden', minHeight: { xs: '78vh', md: 'calc(100vh - 150px)' } }}>
        {loading ? (
          <Box sx={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack spacing={1.5} alignItems="center">
              <CircularProgress sx={{ color: '#e53935' }} />
              <Typography sx={{ color: '#657483', fontWeight: 800 }}>Loading messages</Typography>
            </Stack>
          </Box>
        ) : error ? (
          <Box sx={{ p: 2.5 }}>
            <Alert severity="error">{error}</Alert>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '380px minmax(0, 1fr)' },
              minHeight: { xs: '78vh', md: 'calc(100vh - 150px)' },
            }}
          >
            <Box sx={{ borderRight: { lg: '1px solid #e4eaf0' }, bgcolor: '#fbfcfd', minHeight: 0 }}>
              <Box sx={{ p: 2, borderBottom: '1px solid #e4eaf0' }}>
                <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Box>
                    <Typography sx={{ fontWeight: 950, color: '#17212b', fontSize: 26, lineHeight: 1.1 }}>
                      Inbox
                    </Typography>
                    <Typography sx={{ color: '#657483', mt: 0.4 }}>
                      {conversations.length} conversation{conversations.length === 1 ? '' : 's'}
                    </Typography>
                  </Box>
                  <Box sx={{ width: 42, height: 42, borderRadius: 1.4, bgcolor: '#fff1f1', color: '#e53935', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ChatBubbleOutlineOutlinedIcon />
                  </Box>
                </Stack>
                <TextField
                  fullWidth
                  size="small"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder={`Search ${currentUser?.role === 'trainer' ? 'clients' : 'trainers'}`}
                  sx={fieldSx}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: '#8a98a6' }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              <Box sx={{ maxHeight: { lg: 'calc(100vh - 305px)' }, overflowY: 'auto', p: 1.3 }}>
                {filteredConversations.length ? filteredConversations.map((conversation) => {
                  const active = selectedChatId === conversation._id;
                  return (
                    <Paper
                      key={conversation._id}
                      elevation={0}
                      component="button"
                      onClick={() => handleSelectConversation(conversation)}
                      sx={{
                        width: '100%',
                        textAlign: 'left',
                        border: active ? '1px solid #ffc4c4' : '1px solid #e4eaf0',
                        bgcolor: active ? '#fff1f1' : '#fff',
                        borderRadius: 1.6,
                        p: 1.3,
                        mb: 1,
                        cursor: 'pointer',
                        transition: 'background-color 0.2s ease, border-color 0.2s ease',
                        '&:hover': { bgcolor: active ? '#fff1f1' : '#f7fafc', borderColor: active ? '#e53935' : '#ccd7e1' },
                      }}
                    >
                      <Stack direction="row" spacing={1.2} alignItems="center">
                        <Avatar src={conversation.otherAvatar} sx={{ bgcolor: '#e53935', width: 50, height: 50, fontWeight: 900 }}>
                          {getInitials(conversation.otherName)}
                        </Avatar>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
                            <Typography sx={{ fontWeight: 950, color: '#17212b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {conversation.otherName}
                            </Typography>
                            <Typography sx={{ color: '#99a6b2', fontSize: 12, fontWeight: 900, flexShrink: 0 }}>
                              {formatRelativeTime(conversation.lastMessageDate)}
                            </Typography>
                          </Stack>
                          <Typography sx={{ color: '#657483', fontSize: 14, mt: 0.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {conversation.lastMessage}
                          </Typography>
                        </Box>
                      </Stack>
                    </Paper>
                  );
                }) : (
                  <EmptyState title="No conversations" body="Start a conversation from a trainer profile and it will appear here." />
                )}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              {selectedConversation ? (
                <>
                  <Box sx={{ p: 2, borderBottom: '1px solid #e4eaf0', bgcolor: '#fff' }}>
                    <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                      <Stack direction="row" spacing={1.4} alignItems="center" sx={{ minWidth: 0 }}>
                        <Avatar src={selectedConversation.otherAvatar} sx={{ bgcolor: '#e53935', width: 48, height: 48, fontWeight: 900 }}>
                          {getInitials(selectedConversation.otherName)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 950, color: '#17212b', fontSize: 20, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {selectedConversation.otherName}
                          </Typography>
                          <Typography sx={{ color: '#657483', fontSize: 13 }}>
                            {selectedConversation.messageCount} messages
                          </Typography>
                        </Box>
                      </Stack>
                    </Stack>
                  </Box>

                  <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 1.5, md: 2.5 }, bgcolor: '#f7f9fb' }}>
                    {selectedMessages.length ? (
                      <Stack spacing={1.4}>
                        {selectedMessages.map((message) => {
                          const own = isOwnMessage(message, currentUserId);
                          return (
                            <Box key={message._id || `${message.createdAt}-${message.message}`} sx={{ display: 'flex', justifyContent: own ? 'flex-end' : 'flex-start' }}>
                              <Box
                                sx={{
                                  maxWidth: { xs: '86%', md: '68%' },
                                  px: 1.7,
                                  py: 1.15,
                                  borderRadius: own ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                                  bgcolor: own ? '#e53935' : '#fff',
                                  color: own ? '#fff' : '#17212b',
                                  border: own ? '1px solid #e53935' : '1px solid #e4eaf0',
                                  boxShadow: own ? '0 10px 20px rgba(229,57,53,0.16)' : '0 8px 18px rgba(23,33,43,0.05)',
                                }}
                              >
                                <Typography sx={{ lineHeight: 1.55, overflowWrap: 'anywhere' }}>{message.message}</Typography>
                                <Typography sx={{ mt: 0.45, fontSize: 11, color: own ? 'rgba(255,255,255,0.72)' : '#98a6b3', textAlign: 'right' }}>
                                  {formatFullTime(message.createdAt)}
                                </Typography>
                              </Box>
                            </Box>
                          );
                        })}
                      </Stack>
                    ) : (
                      <EmptyState title={`Start with ${selectedConversation.otherName}`} body="Send a quick message to keep the conversation moving." />
                    )}
                  </Box>

                  <Box sx={{ p: 1.6, borderTop: '1px solid #e4eaf0', bgcolor: '#fff' }}>
                    <Stack direction="row" spacing={1} alignItems="flex-end">
                      <Tooltip title="Attachments">
                        <span>
                          <IconButton disabled sx={{ border: '1px solid #e4eaf0', borderRadius: 1.3 }}>
                            <AttachFileIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <TextField
                        fullWidth
                        multiline
                        maxRows={3}
                        value={messageDraft}
                        onChange={(event) => setMessageDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            sendMessage();
                          }
                        }}
                        placeholder="Type a message"
                        sx={fieldSx}
                      />
                      <IconButton
                        onClick={sendMessage}
                        disabled={!messageDraft.trim()}
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: 1.4,
                          bgcolor: messageDraft.trim() ? '#e53935' : '#edf2f6',
                          color: messageDraft.trim() ? '#fff' : '#91a0ad',
                          '&:hover': { bgcolor: messageDraft.trim() ? '#c62828' : '#edf2f6' },
                        }}
                      >
                        <SendIcon />
                      </IconButton>
                    </Stack>
                  </Box>
                </>
              ) : (
                <Box sx={{ flex: 1, bgcolor: '#f7f9fb' }}>
                  <EmptyState title="Your messages" body="Select a conversation to start messaging." />
                </Box>
              )}
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default Messages;
