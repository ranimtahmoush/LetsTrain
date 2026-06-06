import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import AddIcon from '@mui/icons-material/Add';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import DashboardCustomizeOutlinedIcon from '@mui/icons-material/DashboardCustomizeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import ReviewsOutlinedIcon from '@mui/icons-material/ReviewsOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SearchIcon from '@mui/icons-material/Search';
import SendIcon from '@mui/icons-material/Send';
import StarIcon from '@mui/icons-material/Star';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import dayjs from 'dayjs';

const API_URL = 'http://localhost:5000/api';
const drawerWidth = 276;

const classTitleSuggestions = [
  'Yoga Morning Flow',
  'Pilates Evening Session',
  'HIIT Cardio Blast',
  'Strength Training Boot Camp',
  'Dance Fitness Party',
  'Beginner Mobility Flow',
  'Core Strength Session',
  'Cardio Conditioning',
  'Meditation and Recovery',
  'Full Body Workout',
];

const categoryOptions = [
  'Yoga',
  'Pilates',
  'HIIT',
  'Strength Training',
  'Cardio',
  'Dance',
  'Meditation',
  'Other',
];

const defaultClassForm = {
  title: '',
  description: '',
  category: 'Yoga',
  maxParticipants: 10,
  price: '',
  date: '',
  duration: 60,
  location: '',
  level: 'All Levels',
  equipment: '',
};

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
  '& .MuiInputLabel-root': {
    color: '#657483',
    fontWeight: 600,
  },
};

const buttonSx = {
  borderRadius: 1.3,
  minHeight: 44,
  fontWeight: 900,
  textTransform: 'none',
};

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'LT';
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

function formatDate(value, options) {
  if (!value) return 'Not scheduled';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not scheduled';
  return date.toLocaleDateString('en-US', options || {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(value) {
  if (!value) return 'Not scheduled';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not scheduled';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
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

function formatMoney(value) {
  const amount = Number(value || 0);
  return `$${amount.toFixed(2)}`;
}

function parseSlotToMinutes(slot) {
  const [hours, minutes] = String(slot || '').split(':').map((part) => parseInt(part, 10));
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

const availabilitySlotOptions = Array.from({ length: ((18 * 60) - (9 * 60)) / 30 }, (_, index) => {
  const minutes = (9 * 60) + (index * 30);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
});

function formatAvailabilityDateLabel(dateKey) {
  const parsed = dayjs(dateKey);
  if (!parsed.isValid()) return dateKey;
  return parsed.format('dddd, MMM D, YYYY');
}

function getStatusStyles(status) {
  switch (status) {
    case 'confirmed':
      return { bgcolor: '#e8f5e9', color: '#1b5e20', borderColor: '#b7dfba' };
    case 'completed':
      return { bgcolor: '#e8f1ff', color: '#174ea6', borderColor: '#bed3fb' };
    case 'cancelled':
      return { bgcolor: '#ffebee', color: '#b71c1c', borderColor: '#ffc4c4' };
    case 'pending':
    default:
      return { bgcolor: '#fff6df', color: '#8a5b00', borderColor: '#f4d48c' };
  }
}

function getApiError(err, fallback) {
  if (err.response?.data?.msg) return err.response.data.msg;
  if (err.response?.data?.error) return err.response.data.error;
  if (err.request) return 'Cannot reach the backend server at http://localhost:5000.';
  return fallback;
}

function isOwnMessage(message, currentUserId) {
  const senderId = message.senderId || message.sender?._id || message.sender?.id || message.sender;
  return String(senderId || '') === String(currentUserId || '');
}

function EmptyState({ icon, title, body, action }) {
  return (
    <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 3, md: 4 }, textAlign: 'center', color: '#657483' }}>
      <Box sx={{ width: 54, height: 54, borderRadius: 2, bgcolor: '#f1f5f8', color: '#e53935', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', mb: 1.5 }}>
        {icon}
      </Box>
      <Typography sx={{ fontWeight: 900, color: '#17212b', mb: 0.5 }}>{title}</Typography>
      <Typography sx={{ maxWidth: 460, mx: 'auto', lineHeight: 1.6 }}>{body}</Typography>
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Paper>
  );
}

function SectionTitle({ eyebrow, title, body, action }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      justifyContent="space-between"
      alignItems={{ xs: 'flex-start', sm: 'center' }}
      sx={{ mb: 2.2 }}
    >
      <Box>
        {eyebrow && (
          <Typography sx={{ color: '#e53935', fontSize: 12, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 0.8, mb: 0.5 }}>
            {eyebrow}
          </Typography>
        )}
        <Typography variant="h5" sx={{ fontWeight: 950, color: '#101820', lineHeight: 1.15 }}>
          {title}
        </Typography>
        {body && <Typography sx={{ color: '#657483', mt: 0.7, lineHeight: 1.6 }}>{body}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}

function StatCard({ icon, label, value, detail, color }) {
  return (
    <Paper elevation={0} sx={{ ...surfaceSx, p: 2.25, minHeight: 150 }}>
      <Stack spacing={1.8} sx={{ height: '100%' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 48, height: 48, borderRadius: 1.8, bgcolor: `${color}18`, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {icon}
          </Box>
          <Typography sx={{ color: '#9aa7b3', fontWeight: 800, fontSize: 12 }}>{detail}</Typography>
        </Stack>
        <Box>
          <Typography sx={{ fontSize: { xs: 30, md: 34 }, lineHeight: 1, fontWeight: 950, color: '#111a24' }}>
            {value}
          </Typography>
          <Typography sx={{ color: '#667584', mt: 0.75, fontWeight: 700 }}>{label}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

function StatusChip({ status }) {
  const styles = getStatusStyles(status);
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Pending';
  return (
    <Chip
      size="small"
      label={label}
      sx={{
        bgcolor: styles.bgcolor,
        color: styles.color,
        border: `1px solid ${styles.borderColor}`,
        fontWeight: 900,
      }}
    />
  );
}

const TrainerDashboard = () => {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const [currentUser, setCurrentUser] = useState(null);
  const [trainerProfile, setTrainerProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [classes, setClasses] = useState([]);
  const [chats, setChats] = useState([]);
  const [chatMessages, setChatMessages] = useState({});
  const [selectedChatId, setSelectedChatId] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [createClassOpen, setCreateClassOpen] = useState(false);
  const [classForm, setClassForm] = useState(defaultClassForm);
  const [classSaving, setClassSaving] = useState(false);
  const [availabilityDialogOpen, setAvailabilityDialogOpen] = useState(false);
  const [availabilityDate, setAvailabilityDate] = useState(dayjs());
  const [availabilitySelection, setAvailabilitySelection] = useState([]);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [proposeDialogOpen, setProposeDialogOpen] = useState(false);
  const [proposingBookingId, setProposingBookingId] = useState(null);
  const [proposedDate, setProposedDate] = useState('');
  const [proposedTime, setProposedTime] = useState('');
  const [proposingError, setProposingError] = useState('');
  const [participantDialogClass, setParticipantDialogClass] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, severity: 'success', message: '' });

  const currentUserId = currentUser?._id || currentUser?.id;

  const showMessage = useCallback((message, severity = 'success') => {
    setSnackbar({ open: true, severity, message });
  }, []);

  const getAvailabilitySlotsForDate = useCallback((dateKey) => {
    const exactEntry = (trainerProfile?.availability || []).find((entry) => entry.date === dateKey);
    if (exactEntry) {
      return [...new Set((exactEntry.slots || []).map((slot) => String(slot)))].sort(
        (a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b)
      );
    }

    return [...new Set((trainerProfile?.availabilityTemplate || []).map((slot) => String(slot)))].sort(
      (a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b)
    );
  }, [trainerProfile]);

  const fetchDashboardData = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/trainer-portal-register');
      return;
    }

    const headers = { 'x-auth-token': token };

    try {
      setLoading(true);
      setDashboardError('');

      const [userRes, trainerRes, bookingsRes, classesRes, chatsRes] = await Promise.all([
        axios.get(`${API_URL}/auth/me`, { headers }),
        axios.get(`${API_URL}/trainers/profile/me`, { headers }).catch((err) => ({ error: err, data: null })),
        axios.get(`${API_URL}/bookings`, { headers }).catch((err) => ({ error: err, data: [] })),
        axios.get(`${API_URL}/classes/trainer/my-classes`, { headers }).catch((err) => ({ error: err, data: [] })),
        axios.get(`${API_URL}/chats`, { headers }).catch((err) => ({ error: err, data: [] })),
      ]);

      const user = userRes.data;
      const bookingItems = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
      const classItems = Array.isArray(classesRes.data) ? classesRes.data : [];
      const chatItems = Array.isArray(chatsRes.data) ? chatsRes.data : [];

      setCurrentUser(user);
      setTrainerProfile(trainerRes.data || null);
      setBookings(bookingItems.sort((a, b) => new Date(a.date) - new Date(b.date)));
      setClasses(classItems.sort((a, b) => new Date(a.date) - new Date(b.date)));

      const messagePairs = await Promise.all(chatItems.map(async (chat) => {
        try {
          const messagesRes = await axios.get(`${API_URL}/chats/${chat._id}/messages`, { headers });
          const messages = messagesRes.data?.messages || messagesRes.data || [];
          const otherUser = messagesRes.data?.otherUser
            || (String(chat.client?._id) === String(user._id) ? chat.trainer : chat.client);
          const lastMessage = messages[messages.length - 1];
          return {
            summary: {
              _id: chat._id,
              client: chat.client,
              trainer: chat.trainer,
              otherUser,
              otherName: otherUser?.name || chat.client?.name || 'Client',
              otherAvatar: otherUser?.profilePicture || '',
              lastMessage: lastMessage?.message || 'No messages yet',
              lastMessageDate: lastMessage?.createdAt || chat.createdAt,
              messageCount: messages.length,
            },
            messages,
          };
        } catch (err) {
          const otherUser = String(chat.client?._id) === String(user._id) ? chat.trainer : chat.client;
          return {
            summary: {
              _id: chat._id,
              client: chat.client,
              trainer: chat.trainer,
              otherUser,
              otherName: otherUser?.name || 'Client',
              otherAvatar: otherUser?.profilePicture || '',
              lastMessage: 'Unable to load messages',
              lastMessageDate: chat.createdAt,
              messageCount: 0,
            },
            messages: [],
          };
        }
      }));

      const formattedChats = messagePairs
        .map((item) => item.summary)
        .sort((a, b) => new Date(b.lastMessageDate) - new Date(a.lastMessageDate));
      const messageMap = messagePairs.reduce((acc, item) => {
        acc[item.summary._id] = item.messages;
        return acc;
      }, {});

      setChats(formattedChats);
      setChatMessages(messageMap);
      setSelectedChatId((prev) => {
        if (prev && formattedChats.some((chat) => chat._id === prev)) return prev;
        return formattedChats[0]?._id || '';
      });
    } catch (err) {
      setDashboardError(getApiError(err, 'Failed to load trainer dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const trainerName = trainerProfile?.user?.name || currentUser?.name || 'Trainer';
  const profileImage = trainerProfile?.profilePicture || currentUser?.profilePicture || '';
  const location = trainerProfile?.user?.location || currentUser?.location || 'Not set';
  const phone = trainerProfile?.user?.phone || currentUser?.phone || 'Not set';
  const specialties = trainerProfile?.specialties?.length ? trainerProfile.specialties : ['Personal Training'];
  const rating = Number(trainerProfile?.rating || 0);
  const reviewCount = Number(trainerProfile?.reviewCount || 0);
  const pricePerSession = Number(trainerProfile?.pricePerSession || 0);
  const availabilityMap = useMemo(() => (
    (trainerProfile?.availability || []).reduce((acc, entry) => {
      if (entry?.date) {
        acc[entry.date] = [...new Set((entry.slots || []).map((slot) => String(slot)))].sort(
          (a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b)
        );
      }
      return acc;
    }, {})
  ), [trainerProfile]);
  const availabilityTemplate = useMemo(
    () => [...new Set((trainerProfile?.availabilityTemplate || []).map((slot) => String(slot)))].sort(
      (a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b)
    ),
    [trainerProfile]
  );
  const savedAvailabilityDates = useMemo(
    () => Object.keys(availabilityMap).sort((a, b) => a.localeCompare(b)),
    [availabilityMap]
  );

  const dashboardStats = useMemo(() => {
    const completed = bookings.filter((booking) => booking.status === 'completed').length;
    const confirmedRevenue = bookings
      .filter((booking) => ['confirmed', 'completed'].includes(booking.status))
      .reduce((sum, booking) => sum + Number(booking.price || 0), 0);
    const uniqueClients = new Set(bookings.map((booking) => booking.client?._id).filter(Boolean)).size;
    const pending = bookings.filter((booking) => booking.status === 'pending').length;

    return [
      {
        label: 'Booked revenue',
        value: formatMoney(confirmedRevenue),
        detail: 'confirmed',
        icon: <MonetizationOnOutlinedIcon />,
        color: '#0f766e',
      },
      {
        label: 'Pending bookings',
        value: pending,
        detail: 'needs reply',
        icon: <EventAvailableOutlinedIcon />,
        color: '#e53935',
      },
      {
        label: 'Unique clients',
        value: uniqueClients,
        detail: 'all time',
        icon: <GroupOutlinedIcon />,
        color: '#3949ab',
      },
      {
        label: 'Sessions done',
        value: completed,
        detail: `${rating.toFixed(1)} rating`,
        icon: <CheckCircleOutlineIcon />,
        color: '#f59e0b',
      },
    ];
  }, [bookings, rating]);

  const upcomingBookings = useMemo(() => (
    bookings
      .filter((booking) => ['pending', 'confirmed'].includes(booking.status))
      .sort((a, b) => new Date(a.date) - new Date(b.date))
  ), [bookings]);

  const activeClasses = useMemo(() => (
    classes
      .filter((classItem) => classItem.status === 'active')
      .sort((a, b) => new Date(a.date) - new Date(b.date))
  ), [classes]);

  const selectedChat = useMemo(
    () => chats.find((chat) => chat._id === selectedChatId) || null,
    [chats, selectedChatId]
  );

  const filteredChats = useMemo(() => {
    const term = chatSearch.trim().toLowerCase();
    if (!term) return chats;
    return chats.filter((chat) => chat.otherName.toLowerCase().includes(term));
  }, [chats, chatSearch]);

  const handleNavigate = (section) => {
    if (section === 'logout') {
      localStorage.removeItem('token');
      navigate('/');
      return;
    }
    setActiveSection(section);
    setMobileOpen(false);
  };

  const handleBookingStatus = async (bookingId, status) => {
    const accepting = status === 'confirmed';
    const successMessage = accepting
      ? 'Booking accepted. The client will see it as confirmed.'
      : 'Booking request rejected. The client will see it as declined.';
    const failureMessage = accepting
      ? 'Could not accept this booking. Please try again.'
      : 'Could not reject this booking. Please try again.';

    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(
        `${API_URL}/bookings/${bookingId}`,
        { status },
        { headers: { 'x-auth-token': token } }
      );
      const updatedBooking = response.data?.booking || response.data;
      setBookings((prev) => prev.map((booking) => (
        booking._id === bookingId ? { ...booking, ...updatedBooking, status } : booking
      )));
      showMessage(response.data?.message || successMessage);
    } catch (err) {
      const apiMessage = getApiError(err, failureMessage);
      showMessage(apiMessage === 'Server error' ? failureMessage : apiMessage, 'error');
    }
  };

  const handleOpenProposeDialog = (bookingId) => {
    setProposingBookingId(bookingId);
    setProposedDate('');
    setProposedTime('');
    setProposingError('');
    setProposeDialogOpen(true);
  };

  const handleOpenAvailabilityDialog = () => {
    const initialDateKey = savedAvailabilityDates[0] || dayjs().format('YYYY-MM-DD');
    setAvailabilityDate(dayjs(initialDateKey));
    setAvailabilitySelection(getAvailabilitySlotsForDate(initialDateKey));
    setAvailabilityError('');
    setAvailabilityDialogOpen(true);
  };

  const handleAvailabilityDateChange = (newDate) => {
    if (!newDate || !newDate.isValid()) return;
    const dateKey = newDate.format('YYYY-MM-DD');
    setAvailabilityDate(newDate);
    setAvailabilitySelection(getAvailabilitySlotsForDate(dateKey));
  };

  const handleToggleAvailabilitySlot = (slot) => {
    setAvailabilitySelection((prev) => {
      const exists = prev.includes(slot);
      const next = exists
        ? prev.filter((item) => item !== slot)
        : [...prev, slot];
      return next.sort((a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b));
    });
  };

  const handleSaveAvailability = async (applyToFuture = false) => {
    if (!trainerProfile?._id) return;

    try {
      setAvailabilitySaving(true);
      setAvailabilityError('');

      const dateKey = availabilityDate.format('YYYY-MM-DD');
      const selectedSlots = [...new Set(availabilitySelection.map((slot) => String(slot)))].sort(
        (a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b)
      );
      const existingAvailability = Array.isArray(trainerProfile?.availability) ? trainerProfile.availability : [];
      const availability = existingAvailability
        .filter((entry) => entry?.date && entry.date !== dateKey)
        .filter((entry) => !applyToFuture || entry.date < dateKey)
        .map((entry) => ({
          date: entry.date,
          slots: [...new Set((entry.slots || []).map((slot) => String(slot)))].sort(
            (a, b) => parseSlotToMinutes(a) - parseSlotToMinutes(b)
          ),
        }))
        .filter((entry) => Array.isArray(entry.slots) && entry.slots.length > 0)
        .concat({
          date: dateKey,
          slots: selectedSlots,
        })
        .sort((a, b) => a.date.localeCompare(b.date));

      const token = localStorage.getItem('token');
      const updatePayload = {
        availability,
      };

      if (applyToFuture) {
        updatePayload.availabilityTemplate = selectedSlots;
      }

      const response = await axios.put(
        `${API_URL}/trainers/${trainerProfile._id}`,
        updatePayload,
        { headers: { 'x-auth-token': token } }
      );

      setTrainerProfile(response.data);
      showMessage('Availability updated successfully.');
      setAvailabilityDialogOpen(false);
    } catch (err) {
      setAvailabilityError(getApiError(err, 'Could not save availability. Please try again.'));
    } finally {
      setAvailabilitySaving(false);
    }
  };

  const handleOpenParticipants = (classItem) => {
    setParticipantDialogClass(classItem);
  };

  const handleCloseParticipants = () => {
    setParticipantDialogClass(null);
  };

  const handleProposedTimeSubmit = async () => {
    if (!proposedDate || !proposedTime) {
      setProposingError('Please select both date and time');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/bookings/${proposingBookingId}/propose-time`,
        { proposedDate, proposedTime },
        { headers: { 'x-auth-token': token } }
      );
      setBookings((prev) => prev.map((booking) => (
        booking._id === proposingBookingId ? response.data : booking
      )));
      setProposeDialogOpen(false);
      showMessage('New time proposal sent to client.');
    } catch (err) {
      setProposingError(getApiError(err, 'Failed to propose new time.'));
    }
  };

  const handleCancelClass = async (classId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/classes/${classId}`, {
        headers: { 'x-auth-token': token },
      });
      setClasses((prev) => prev.map((classItem) => (
        classItem._id === classId ? { ...classItem, status: 'cancelled' } : classItem
      )));
      showMessage('Class cancelled.');
    } catch (err) {
      showMessage(getApiError(err, 'Failed to cancel class.'), 'error');
    }
  };

  const handleCreateClass = async (event) => {
    event.preventDefault();
    setClassSaving(true);

    try {
      const token = localStorage.getItem('token');
      const payload = {
        ...classForm,
        maxParticipants: Number(classForm.maxParticipants),
        price: Number(classForm.price),
        duration: Number(classForm.duration),
      };
      const response = await axios.post(`${API_URL}/classes`, payload, {
        headers: { 'x-auth-token': token },
      });
      setClasses((prev) => [...prev, response.data].sort((a, b) => new Date(a.date) - new Date(b.date)));
      setClassForm(defaultClassForm);
      setCreateClassOpen(false);
      setActiveSection('classes');
      showMessage('Class created successfully.');
    } catch (err) {
      showMessage(getApiError(err, 'Failed to create class.'), 'error');
    } finally {
      setClassSaving(false);
    }
  };

  const handleSendMessage = async () => {
    const text = messageDraft.trim();
    if (!text || !selectedChatId) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      _id: tempId,
      sender: currentUser,
      senderId: currentUserId,
      message: text,
      createdAt: new Date().toISOString(),
    };

    setMessageDraft('');
    setChatMessages((prev) => ({
      ...prev,
      [selectedChatId]: [...(prev[selectedChatId] || []), optimisticMessage],
    }));
    setChats((prev) => prev.map((chat) => (
      chat._id === selectedChatId
        ? { ...chat, lastMessage: text, lastMessageDate: optimisticMessage.createdAt, messageCount: chat.messageCount + 1 }
        : chat
    )));

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/chats/${selectedChatId}/messages`,
        { message: text },
        { headers: { 'x-auth-token': token } }
      );
      setChatMessages((prev) => ({
        ...prev,
        [selectedChatId]: (prev[selectedChatId] || []).map((message) => (
          message._id === tempId ? response.data : message
        )),
      }));
    } catch (err) {
      setChatMessages((prev) => ({
        ...prev,
        [selectedChatId]: (prev[selectedChatId] || []).filter((message) => message._id !== tempId),
      }));
      showMessage(getApiError(err, 'Failed to send message.'), 'error');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: <DashboardCustomizeOutlinedIcon /> },
    { id: 'messages', label: 'Messages', icon: <ChatBubbleOutlineOutlinedIcon />, count: chats.length },
    { id: 'bookings', label: 'Bookings', icon: <EventAvailableOutlinedIcon />, count: bookings.filter((booking) => booking.status === 'pending').length },
    { id: 'classes', label: 'Classes', icon: <ScheduleOutlinedIcon />, count: activeClasses.length },
    { id: 'earnings', label: 'Earnings', icon: <MonetizationOnOutlinedIcon /> },
    { id: 'reviews', label: 'Reviews', icon: <ReviewsOutlinedIcon /> },
    { id: 'logout', label: 'Logout', icon: <LogoutIcon /> },
  ];

  const drawer = (
    <Box sx={{ height: '100%', bgcolor: '#111b26', color: '#fff', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ px: 2.4, py: 2.2 }}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box sx={{ width: 42, height: 42, borderRadius: 1.5, bgcolor: '#e53935', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FitnessCenterIcon />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 950, fontSize: 20 }}>LetsTrain</Typography>
            <Typography sx={{ color: '#93a4b5', fontSize: 13 }}>Trainer workspace</Typography>
          </Box>
        </Stack>
      </Box>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
      <List sx={{ px: 1.4, py: 1.6, flex: 1 }}>
        {navItems.map((item) => {
          const selected = activeSection === item.id;
          return (
            <ListItemButton
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              sx={{
                mb: 0.7,
                borderRadius: 1.4,
                color: selected ? '#fff' : '#c8d3de',
                bgcolor: selected ? '#e53935' : 'transparent',
                '&:hover': { bgcolor: selected ? '#d32f2f' : 'rgba(255,255,255,0.07)' },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: selected ? '#fff' : '#8fa0af' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: selected ? 900 : 750, fontSize: 15 }}
              />
              {!!item.count && (
                <Chip
                  size="small"
                  label={item.count}
                  sx={{
                    height: 22,
                    bgcolor: selected ? '#fff' : 'rgba(255,255,255,0.08)',
                    color: selected ? '#e53935' : '#fff',
                    fontWeight: 900,
                  }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ p: 1.8 }}>
        <Paper elevation={0} sx={{ p: 1.5, borderRadius: 1.6, bgcolor: 'rgba(255,255,255,0.06)', color: '#fff' }}>
          <Stack direction="row" spacing={1.2} alignItems="center">
            <Avatar src={profileImage} sx={{ bgcolor: '#e53935', width: 38, height: 38, fontWeight: 900 }}>
              {getInitials(trainerName)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{trainerName}</Typography>
              <Typography sx={{ color: '#9fb0bf', fontSize: 12 }}>Professional trainer</Typography>
            </Box>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );

  const renderHeader = () => (
    <Stack
      direction={{ xs: 'column', lg: 'row' }}
      spacing={2}
      justifyContent="space-between"
      alignItems={{ xs: 'stretch', lg: 'center' }}
      sx={{ mb: 3 }}
    >
      <Box>
        <Typography sx={{ color: '#e53935', fontWeight: 950, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.9 }}>
          Trainer dashboard
        </Typography>
        <Typography variant="h4" sx={{ color: '#111a24', fontWeight: 950, mt: 0.4, lineHeight: 1.1 }}>
          Welcome back, {trainerName.split(' ')[0] || 'Trainer'}
        </Typography>
        <Typography sx={{ color: '#657483', mt: 0.8 }}>
          Manage your fitness business in one place.
        </Typography>
      </Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
        <Button
          variant="outlined"
          startIcon={<CalendarMonthOutlinedIcon />}
          onClick={handleOpenAvailabilityDialog}
          sx={{ ...buttonSx, borderColor: '#d7e0e8', color: '#17212b', bgcolor: '#fff', px: 2, '&:hover': { borderColor: '#e53935', bgcolor: '#fff5f5' } }}
        >
          Set availability
        </Button>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCreateClassOpen(true)}
          sx={{ ...buttonSx, bgcolor: '#e53935', px: 2.2, boxShadow: '0 12px 24px rgba(229,57,53,0.22)', '&:hover': { bgcolor: '#c62828' } }}
        >
          Create class
        </Button>
        <Button
          variant="outlined"
          startIcon={<ChatBubbleOutlineOutlinedIcon />}
          onClick={() => setActiveSection('messages')}
          sx={{ ...buttonSx, borderColor: '#d7e0e8', color: '#17212b', bgcolor: '#fff', px: 2, '&:hover': { borderColor: '#e53935', bgcolor: '#fff5f5' } }}
        >
          Inbox
        </Button>
        <Button
          variant="outlined"
          startIcon={<EditOutlinedIcon />}
          onClick={() => navigate('/edit-trainer-profile')}
          sx={{ ...buttonSx, borderColor: '#d7e0e8', color: '#17212b', bgcolor: '#fff', px: 2, '&:hover': { borderColor: '#e53935', bgcolor: '#fff5f5' } }}
        >
          Edit profile
        </Button>
      </Stack>
    </Stack>
  );

  const renderStats = () => (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
        gap: 2,
        mb: 3,
      }}
    >
      {dashboardStats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </Box>
  );

  const renderProfilePanel = () => (
    <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 2.4, md: 3 }, overflow: 'hidden' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems={{ xs: 'flex-start', md: 'center' }}>
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          badgeContent={<StarIcon sx={{ color: '#fff', fontSize: 17 }} />}
          sx={{ '& .MuiBadge-badge': { bgcolor: '#f59e0b', width: 28, height: 28, borderRadius: '50%', border: '2px solid #fff' } }}
        >
          <Avatar src={profileImage} sx={{ width: 104, height: 104, bgcolor: '#e53935', fontSize: 30, fontWeight: 950 }}>
            {getInitials(trainerName)}
          </Avatar>
        </Badge>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 950, color: '#101820' }}>{trainerName}</Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Tooltip title="View public profile">
                <span>
                  <IconButton
                    disabled={!trainerProfile?._id}
                    onClick={() => navigate(`/trainer/${trainerProfile._id}`)}
                    sx={{ border: '1px solid #d7e0e8', borderRadius: 1.3 }}
                  >
                    <VisibilityOutlinedIcon />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Edit profile">
                <IconButton onClick={() => navigate('/edit-trainer-profile')} sx={{ border: '1px solid #d7e0e8', borderRadius: 1.3 }}>
                  <EditOutlinedIcon />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>
          <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.6, display: 'none' }}>
            {specialties.map((specialty) => (
              <Chip key={specialty} label={specialty} sx={{ bgcolor: '#fff1f1', color: '#c62828', fontWeight: 900 }} />
            ))}
          </Stack>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
              gap: 1.5,
              mt: 2.2,
            }}
          >
            {[
              { icon: <CalendarMonthOutlinedIcon />, label: 'Experience', value: `${trainerProfile?.experience || 0} years` },
              { icon: <MonetizationOnOutlinedIcon />, label: 'Session price', value: pricePerSession ? formatMoney(pricePerSession) : 'Not set' },
              { icon: <PlaceOutlinedIcon />, label: 'Location', value: location },
              { icon: <PhoneOutlinedIcon />, label: 'Phone', value: phone },
            ].map((item) => (
              <Box key={item.label} sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={0.9} alignItems="center" sx={{ color: '#7a8997', mb: 0.35 }}>
                  {React.cloneElement(item.icon, { sx: { fontSize: 18 } })}
                  <Typography sx={{ fontSize: 12, fontWeight: 900, textTransform: 'uppercase' }}>{item.label}</Typography>
                </Stack>
                <Typography sx={{ fontWeight: 800, color: '#17212b', overflowWrap: 'anywhere' }}>{item.value}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Stack>
    </Paper>
  );

  const renderBookingCard = (booking, compact = false) => {
    const clientName = booking.client?.name || 'Client';
    const clientId = booking.client?._id;
    const matchingChat = chats.find((chat) => String(chat.otherUser?._id) === String(clientId));

    return (
      <Paper key={booking._id} elevation={0} sx={{ border: '1px solid #e4eaf0', borderRadius: 1.8, p: compact ? 1.7 : 2, bgcolor: '#fff' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
          <Stack direction="row" spacing={1.4} alignItems="center" sx={{ minWidth: 0 }}>
            <Avatar sx={{ bgcolor: '#e53935', fontWeight: 900 }}>{getInitials(clientName)}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 950, color: '#17212b' }}>{clientName}</Typography>
              <Typography sx={{ color: '#667584', fontSize: 14 }}>
                {formatDate(booking.date)} at {booking.time} - {booking.duration} min
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <StatusChip status={booking.status} />
            <Typography sx={{ color: '#0f766e', fontWeight: 950 }}>{formatMoney(booking.price)}</Typography>
          </Stack>
        </Stack>
        {!compact && booking.notes && (
          <Typography sx={{ color: '#657483', mt: 1.5, p: 1.3, bgcolor: '#f7fafc', borderRadius: 1.3 }}>
            {booking.notes}
          </Typography>
        )}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1.6 }}>
          {booking.status === 'pending' && (
            <>
              <Button
                variant="contained"
                startIcon={<CheckCircleOutlineIcon />}
                onClick={() => handleBookingStatus(booking._id, 'confirmed')}
                sx={{ ...buttonSx, bgcolor: '#15803d', '&:hover': { bgcolor: '#166534' } }}
              >
                Accept
              </Button>
              <Button
                variant="outlined"
                startIcon={<CloseOutlinedIcon />}
                onClick={() => handleBookingStatus(booking._id, 'cancelled')}
                sx={{ ...buttonSx, borderColor: '#ffc4c4', color: '#c62828', '&:hover': { bgcolor: '#fff5f5', borderColor: '#e53935' } }}
              >
                Decline
              </Button>
              <Button
                variant="outlined"
                startIcon={<CalendarMonthOutlinedIcon />}
                onClick={() => handleOpenProposeDialog(booking._id)}
                sx={{ ...buttonSx, borderColor: '#ffc4c4', color: '#b45309', '&:hover': { bgcolor: '#fff6df', borderColor: '#f4d48c' } }}
              >
                Propose time
              </Button>
            </>
          )}
          <Button
            variant="outlined"
            startIcon={<ChatBubbleOutlineOutlinedIcon />}
            disabled={!matchingChat}
            onClick={() => {
              if (!matchingChat) return;
              setSelectedChatId(matchingChat._id);
              setActiveSection('messages');
            }}
            sx={{ ...buttonSx, borderColor: '#d7e0e8', color: '#17212b', '&:hover': { bgcolor: '#fff5f5', borderColor: '#e53935' } }}
          >
            Message
          </Button>
        </Stack>
      </Paper>
    );
  };

  const renderClassCard = (classItem) => {
    const capacity = classItem.maxParticipants
      ? Math.min(100, Math.round((Number(classItem.currentParticipants || 0) / Number(classItem.maxParticipants)) * 100))
      : 0;
    const participants = Array.isArray(classItem.participants) ? classItem.participants : [];
    const participantNames = participants
      .map((participant) => participant.user?.name || participant.name || 'Participant')
      .filter(Boolean);
    const visibleParticipantNames = participantNames.slice(0, 3);

    return (
      <Paper key={classItem._id} elevation={0} sx={{ ...surfaceSx, p: 2.2, display: 'flex', flexDirection: 'column', gap: 1.4 }}>
        <Stack direction="row" spacing={1.2} justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 950, color: '#101820', fontSize: 18 }}>{classItem.title}</Typography>
            <Typography sx={{ color: '#657483', mt: 0.3 }}>{formatDateTime(classItem.date)}</Typography>
          </Box>
          <Chip
            size="small"
            label={classItem.status}
            sx={{
              bgcolor: classItem.status === 'active' ? '#e8f5e9' : '#ffebee',
              color: classItem.status === 'active' ? '#1b5e20' : '#b71c1c',
              fontWeight: 900,
            }}
          />
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip size="small" label={classItem.category} sx={{ bgcolor: '#eef2ff', color: '#3949ab', fontWeight: 850 }} />
          <Chip size="small" label={classItem.level || 'All Levels'} sx={{ bgcolor: '#f1f5f8', color: '#34404b', fontWeight: 850 }} />
        </Stack>
        <Typography sx={{ color: '#4f5f6d', lineHeight: 1.55 }}>
          {classItem.description || 'No class description yet.'}
        </Typography>
        <Box>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.7 }}>
            <Typography sx={{ color: '#657483', fontWeight: 800, fontSize: 13 }}>Participants</Typography>
            <Typography sx={{ color: '#17212b', fontWeight: 950, fontSize: 13 }}>
              {classItem.currentParticipants || 0}/{classItem.maxParticipants}
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={capacity}
            sx={{ height: 8, borderRadius: 999, bgcolor: '#edf2f6', '& .MuiLinearProgress-bar': { bgcolor: '#e53935', borderRadius: 999 } }}
          />
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            sx={{ mt: 1.2 }}
          >
            {participantNames.length ? (
              <Stack direction="row" spacing={0.7} flexWrap="wrap" useFlexGap>
                {visibleParticipantNames.map((name) => (
                  <Chip
                    key={`${classItem._id}-${name}`}
                    size="small"
                    avatar={<Avatar sx={{ bgcolor: '#fff', color: '#e53935', fontSize: 11, fontWeight: 950 }}>{getInitials(name)}</Avatar>}
                    label={name}
                    sx={{ bgcolor: '#fff5f5', color: '#17212b', border: '1px solid #ffd7d7', fontWeight: 800 }}
                  />
                ))}
                {participantNames.length > visibleParticipantNames.length && (
                  <Chip
                    size="small"
                    label={`+${participantNames.length - visibleParticipantNames.length} more`}
                    sx={{ bgcolor: '#f1f5f8', color: '#657483', fontWeight: 850 }}
                  />
                )}
              </Stack>
            ) : (
              <Typography sx={{ color: '#8a98a6', fontSize: 13, fontWeight: 700 }}>
                No participants yet
              </Typography>
            )}
            <Button
              size="small"
              startIcon={<GroupOutlinedIcon />}
              onClick={() => handleOpenParticipants(classItem)}
              sx={{ color: '#e53935', fontWeight: 900, textTransform: 'none', px: 0.5 }}
            >
              View participants
            </Button>
          </Stack>
        </Box>
        <Stack direction="row" spacing={1.2} justifyContent="space-between" alignItems="center">
          <Stack direction="row" spacing={1.5} sx={{ color: '#657483' }}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <PlaceOutlinedIcon sx={{ fontSize: 18 }} />
              <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{classItem.location}</Typography>
            </Stack>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <MonetizationOnOutlinedIcon sx={{ fontSize: 18 }} />
              <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{formatMoney(classItem.price)}</Typography>
            </Stack>
          </Stack>
          {classItem.status === 'active' && (
            <Button
              size="small"
              onClick={() => handleCancelClass(classItem._id)}
              sx={{ color: '#c62828', fontWeight: 900, textTransform: 'none' }}
            >
              Cancel
            </Button>
          )}
        </Stack>
      </Paper>
    );
  };

  const renderOverview = () => (
    <>
      {renderStats()}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.35fr 0.9fr' }, gap: 2.5 }}>
        <Stack spacing={2.5}>
          {renderProfilePanel()}
          <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 2.2, md: 2.7 } }}>
            <SectionTitle
              title="Next bookings"
              action={(
                <Button onClick={() => setActiveSection('bookings')} sx={{ ...buttonSx, color: '#e53935' }}>
                  View all
                </Button>
              )}
            />
            <Stack spacing={1.3}>
              {upcomingBookings.length ? upcomingBookings.slice(0, 3).map((booking) => renderBookingCard(booking, true)) : (
                <EmptyState
                  icon={<EventAvailableOutlinedIcon />}
                  title="No upcoming bookings"
                  body="New requests will appear here"
                />
              )}
            </Stack>
          </Paper>
        </Stack>
        <Stack spacing={2.5}>
          <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 2.2, md: 2.7 } }}>
            <SectionTitle
              title="Client messages"
              action={(
                <Button onClick={() => setActiveSection('messages')} sx={{ ...buttonSx, color: '#e53935' }}>
                  Open inbox
                </Button>
              )}
            />
            <Stack spacing={1.1}>
              {chats.length ? chats.slice(0, 4).map((chat) => (
                <ListItemButton
                  key={chat._id}
                  onClick={() => {
                    setSelectedChatId(chat._id);
                    setActiveSection('messages');
                  }}
                  sx={{ borderRadius: 1.5, border: '1px solid #e4eaf0', bgcolor: '#fff', py: 1.2 }}
                >
                  <Avatar src={chat.otherAvatar} sx={{ bgcolor: '#e53935', mr: 1.4 }}>
                    {getInitials(chat.otherName)}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography sx={{ fontWeight: 950, color: '#17212b' }}>{chat.otherName}</Typography>
                    <Typography sx={{ color: '#657483', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 14 }}>
                      {chat.lastMessage}
                    </Typography>
                  </Box>
                  <Typography sx={{ color: '#9aa7b3', fontSize: 12, fontWeight: 800 }}>
                    {formatRelativeTime(chat.lastMessageDate)}
                  </Typography>
                </ListItemButton>
              )) : (
                <EmptyState
                  icon={<ChatBubbleOutlineOutlinedIcon />}
                  title="No conversations yet"
                  body="Conversations will appear here"
                />
              )}
            </Stack>
          </Paper>

          <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 2.2, md: 2.7 } }}>
            <SectionTitle
              title="Upcoming classes"
              action={(
                <Button onClick={() => setCreateClassOpen(true)} startIcon={<AddIcon />} sx={{ ...buttonSx, color: '#e53935' }}>
                  Add
                </Button>
              )}
            />
            <Stack spacing={1.3}>
              {activeClasses.length ? activeClasses.slice(0, 2).map(renderClassCard) : (
                <EmptyState
                  icon={<ScheduleOutlinedIcon />}
                  title="No active classes"
                  body="Create your first class to get started"
                  action={(
                    <Button variant="contained" onClick={() => setCreateClassOpen(true)} sx={{ ...buttonSx, bgcolor: '#e53935', '&:hover': { bgcolor: '#c62828' } }}>
                      Create class
                    </Button>
                  )}
                />
              )}
            </Stack>
          </Paper>
        </Stack>
      </Box>
    </>
  );

  const renderMessages = () => {
    const messages = selectedChatId ? (chatMessages[selectedChatId] || []) : [];

    return (
      <Paper elevation={0} sx={{ ...surfaceSx, overflow: 'hidden', minHeight: { xs: '72vh', md: 'calc(100vh - 190px)' } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '340px minmax(0, 1fr)' },
            minHeight: { xs: '72vh', md: 'calc(100vh - 190px)' },
          }}
        >
          <Box sx={{ borderRight: { lg: '1px solid #e4eaf0' }, bgcolor: '#fbfcfd', minHeight: 0 }}>
            <Box sx={{ p: 2, borderBottom: '1px solid #e4eaf0' }}>
              <SectionTitle title="Messages" />
              <TextField
                fullWidth
                size="small"
                value={chatSearch}
                onChange={(event) => setChatSearch(event.target.value)}
                placeholder="Search clients"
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
            <Box sx={{ maxHeight: { lg: 'calc(100vh - 340px)' }, overflowY: 'auto', p: 1.2 }}>
              {filteredChats.length ? filteredChats.map((chat) => {
                const active = selectedChatId === chat._id;
                return (
                  <ListItemButton
                    key={chat._id}
                    onClick={() => setSelectedChatId(chat._id)}
                    sx={{
                      borderRadius: 1.6,
                      mb: 0.8,
                      bgcolor: active ? '#fff1f1' : '#fff',
                      border: active ? '1px solid #ffc4c4' : '1px solid #e4eaf0',
                      '&:hover': { bgcolor: active ? '#fff1f1' : '#f7fafc' },
                    }}
                  >
                    <Avatar src={chat.otherAvatar} sx={{ bgcolor: '#e53935', mr: 1.3 }}>
                      {getInitials(chat.otherName)}
                    </Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Stack direction="row" justifyContent="space-between" spacing={1}>
                        <Typography sx={{ fontWeight: 950, color: '#17212b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {chat.otherName}
                        </Typography>
                        <Typography sx={{ color: '#99a6b2', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                          {formatRelativeTime(chat.lastMessageDate)}
                        </Typography>
                      </Stack>
                      <Typography sx={{ color: '#657483', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {chat.lastMessage}
                      </Typography>
                    </Box>
                  </ListItemButton>
                );
              }) : (
                <Box sx={{ p: 2 }}>
                  <Box sx={{ textAlign: 'center', color: '#657483', py: 4 }}>
                    <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 40, color: '#d0d8e0', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography sx={{ fontWeight: 800, color: '#17212b' }}>No messages</Typography>
                    <Typography sx={{ fontSize: 14 }}>Client conversations will appear here.</Typography>
                  </Box>
                </Box>
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            {selectedChat ? (
              <>
                <Box sx={{ p: 2, borderBottom: '1px solid #e4eaf0', bgcolor: '#fff' }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 950, color: '#17212b', fontSize: 18 }}>{selectedChat.otherName}</Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={<PersonOutlinedIcon />}
                      sx={{ ...buttonSx, display: { xs: 'none', sm: 'inline-flex' }, borderColor: '#d7e0e8', color: '#17212b' }}
                    >
                      Client
                    </Button>
                  </Stack>
                </Box>

                <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 1.5, md: 2.5 }, bgcolor: '#f7f9fb' }}>
                  {messages.length ? (
                    <Stack spacing={1.4}>
                      {messages.map((message) => {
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
                                {formatRelativeTime(message.createdAt)}
                              </Typography>
                            </Box>
                          </Box>
                        );
                      })}
                    </Stack>
                  ) : (
                    <EmptyState
                      icon={<ChatBubbleOutlineOutlinedIcon />}
                      title="No messages"
                    />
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
                          handleSendMessage();
                        }
                      }}
                      placeholder="Type a message"
                      sx={fieldSx}
                    />
                    <IconButton
                      onClick={handleSendMessage}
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
              <Box sx={{ flex: 1, p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#f7f9fb' }}>
                <Box sx={{ width: 80, height: 80, borderRadius: 3, bgcolor: '#fff1f1', color: '#e53935', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                  <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 40 }} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 950, color: '#17212b', mb: 0.8 }}>Your messages</Typography>
                <Typography sx={{ color: '#657483', textAlign: 'center', maxWidth: 280 }}>Select a conversation to start messaging</Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Paper>
    );
  };

  const renderBookings = () => (
    <Box>
      <SectionTitle
        title="Client bookings"
      />
      {bookings.length ? (
        <Stack spacing={1.5}>
          {bookings.map((booking) => renderBookingCard(booking))}
        </Stack>
      ) : (
        <EmptyState
          icon={<EventAvailableOutlinedIcon />}
          title="No bookings yet"
          body="When clients book your sessions, they will appear here."
        />
      )}
    </Box>
  );

  const renderClasses = () => (
    <Box>
      <SectionTitle
        title="Group classes"
        action={(
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateClassOpen(true)}
            sx={{ ...buttonSx, bgcolor: '#e53935', '&:hover': { bgcolor: '#c62828' } }}
          >
            Create class
          </Button>
        )}
      />
      {classes.length ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
          {classes.map(renderClassCard)}
        </Box>
      ) : (
        <EmptyState
          icon={<ScheduleOutlinedIcon />}
          title="No classes yet"
          body="Create your first group class and start accepting participants."
          action={(
            <Button variant="contained" onClick={() => setCreateClassOpen(true)} sx={{ ...buttonSx, bgcolor: '#e53935', '&:hover': { bgcolor: '#c62828' } }}>
              Create class
            </Button>
          )}
        />
      )}
    </Box>
  );

  const renderEarnings = () => {
    const paidBookings = bookings.filter((booking) => ['confirmed', 'completed'].includes(booking.status));
    const total = paidBookings.reduce((sum, booking) => sum + Number(booking.price || 0), 0);
    const platformFee = total * 0.1;
    const net = total - platformFee;

    return (
      <Box>
        <SectionTitle
          title="Earnings report"
        />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, mb: 2.5 }}>
          <StatCard icon={<MonetizationOnOutlinedIcon />} label="Gross booked" value={formatMoney(total)} detail="confirmed" color="#0f766e" />
          <StatCard icon={<CloseOutlinedIcon />} label="Platform fee" value={formatMoney(platformFee)} detail="estimated" color="#b45309" />
          <StatCard icon={<CheckCircleOutlineIcon />} label="Estimated net" value={formatMoney(net)} detail="after fee" color="#3949ab" />
        </Box>
        <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 2, md: 2.5 } }}>
          <Typography sx={{ fontWeight: 950, color: '#17212b', mb: 1.4 }}>Recent earning items</Typography>
          <Stack spacing={1}>
            {paidBookings.length ? paidBookings.map((booking) => (
              <Stack
                key={booking._id}
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                justifyContent="space-between"
                sx={{ p: 1.4, border: '1px solid #e4eaf0', borderRadius: 1.4 }}
              >
                <Box>
                  <Typography sx={{ fontWeight: 900 }}>{booking.client?.name || 'Client'}</Typography>
                  <Typography sx={{ color: '#657483', fontSize: 14 }}>{formatDate(booking.date)} at {booking.time}</Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <StatusChip status={booking.status} />
                  <Typography sx={{ color: '#0f766e', fontWeight: 950 }}>{formatMoney(booking.price)}</Typography>
                </Stack>
              </Stack>
            )) : (
              <Typography sx={{ color: '#657483' }}>No confirmed earnings yet.</Typography>
            )}
          </Stack>
        </Paper>
      </Box>
    );
  };

  const renderReviews = () => (
    <Box>
      <SectionTitle
        title="Reviews and rating"
      />
      <Paper elevation={0} sx={{ ...surfaceSx, p: { xs: 2.5, md: 3.5 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ xs: 'flex-start', md: 'center' }}>
          <Box sx={{ width: 132, height: 132, borderRadius: 3, bgcolor: '#fff8e1', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
            <StarIcon sx={{ fontSize: 38 }} />
            <Typography sx={{ fontWeight: 950, fontSize: 30, color: '#17212b' }}>{rating.toFixed(1)}</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 950, fontSize: 22, color: '#17212b' }}>
              {reviewCount ? `${reviewCount} client reviews` : 'No client reviews yet'}
            </Typography>
            <Typography sx={{ color: '#657483', mt: 0.8, lineHeight: 1.7 }}>
              Reviews are collected from clients after sessions. Keep bookings updated and encourage clients to share feedback after completed work.
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );

  const renderActiveSection = () => {
    if (loading) {
      return (
        <Paper elevation={0} sx={{ ...surfaceSx, minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Stack spacing={1.5} alignItems="center">
            <CircularProgress sx={{ color: '#e53935' }} />
            <Typography sx={{ color: '#657483', fontWeight: 800 }}>Loading trainer workspace</Typography>
          </Stack>
        </Paper>
      );
    }

    if (dashboardError) {
      return <Alert severity="error">{dashboardError}</Alert>;
    }

    switch (activeSection) {
      case 'messages':
        return renderMessages();
      case 'bookings':
        return renderBookings();
      case 'classes':
        return renderClasses();
      case 'earnings':
        return renderEarnings();
      case 'reviews':
        return renderReviews();
      case 'overview':
      default:
        return renderOverview();
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f3f6f8' }}>
      <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', justifyContent: 'space-between', position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1300, bgcolor: '#111b26', color: '#fff', px: 1.5, py: 1.2, boxShadow: '0 10px 24px rgba(17,27,38,0.16)' }}>
        <Stack direction="row" spacing={1.1} alignItems="center">
          <IconButton color="inherit" onClick={() => setMobileOpen(true)}>
            <MenuIcon />
          </IconButton>
          <Typography sx={{ fontWeight: 950 }}>LetsTrain</Typography>
        </Stack>
        <Avatar src={profileImage} sx={{ bgcolor: '#e53935', width: 34, height: 34, fontWeight: 900 }}>
          {getInitials(trainerName)}
        </Avatar>
      </Box>

      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            border: 'none',
          },
        }}
        open
      >
        {drawer}
      </Drawer>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            border: 'none',
          },
        }}
      >
        {drawer}
      </Drawer>

      <Box component="main" sx={{ ml: { md: `${drawerWidth}px` }, px: { xs: 1.5, sm: 2.5, xl: 4 }, py: { xs: 9.5, md: 3.5 }, minHeight: '100vh' }}>
        {renderHeader()}
        {renderActiveSection()}
      </Box>

      <Dialog open={createClassOpen} onClose={() => setCreateClassOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 950, color: '#17212b' }}>Create group class</DialogTitle>
        <Box component="form" onSubmit={handleCreateClass}>
          <DialogContent dividers sx={{ bgcolor: '#fbfcfd' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
              <TextField
                label="Class title"
                value={classForm.title}
                onChange={(event) => setClassForm((prev) => ({ ...prev, title: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
                helperText={classTitleSuggestions.includes(classForm.title) ? 'Suggested title selected' : ' '}
              />
              <TextField
                select
                label="Category"
                value={classForm.category}
                onChange={(event) => setClassForm((prev) => ({ ...prev, category: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
                helperText=" "
              >
                {categoryOptions.map((option) => (
                  <MenuItem key={option} value={option}>{option}</MenuItem>
                ))}
              </TextField>
              <Box sx={{ gridColumn: '1 / -1' }}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {classTitleSuggestions.slice(0, 6).map((title) => (
                    <Chip
                      key={title}
                      label={title}
                      onClick={() => setClassForm((prev) => ({ ...prev, title }))}
                      sx={{ bgcolor: classForm.title === title ? '#ffebee' : '#fff', color: classForm.title === title ? '#c62828' : '#34404b', border: '1px solid #d8e1e9', fontWeight: 800 }}
                    />
                  ))}
                </Stack>
              </Box>
              <TextField
                label="Date and time"
                type="datetime-local"
                value={classForm.date}
                onChange={(event) => setClassForm((prev) => ({ ...prev, date: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Location"
                value={classForm.location}
                onChange={(event) => setClassForm((prev) => ({ ...prev, location: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
              />
              <TextField
                label="Max participants"
                type="number"
                value={classForm.maxParticipants}
                onChange={(event) => setClassForm((prev) => ({ ...prev, maxParticipants: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
                inputProps={{ min: 1, max: 50 }}
              />
              <TextField
                label="Price per person"
                type="number"
                value={classForm.price}
                onChange={(event) => setClassForm((prev) => ({ ...prev, price: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
                inputProps={{ min: 0, step: 0.01 }}
              />
              <TextField
                label="Duration"
                type="number"
                value={classForm.duration}
                onChange={(event) => setClassForm((prev) => ({ ...prev, duration: event.target.value }))}
                required
                fullWidth
                sx={fieldSx}
                inputProps={{ min: 15, max: 180 }}
                InputProps={{
                  endAdornment: <InputAdornment position="end">min</InputAdornment>,
                }}
              />
              <TextField
                select
                label="Level"
                value={classForm.level}
                onChange={(event) => setClassForm((prev) => ({ ...prev, level: event.target.value }))}
                fullWidth
                sx={fieldSx}
              >
                {['Beginner', 'Intermediate', 'Advanced', 'All Levels'].map((option) => (
                  <MenuItem key={option} value={option}>{option}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="Equipment"
                value={classForm.equipment}
                onChange={(event) => setClassForm((prev) => ({ ...prev, equipment: event.target.value }))}
                fullWidth
                sx={{ ...fieldSx, gridColumn: '1 / -1' }}
              />
              <TextField
                label="Description"
                value={classForm.description}
                onChange={(event) => setClassForm((prev) => ({ ...prev, description: event.target.value }))}
                required
                fullWidth
                multiline
                minRows={4}
                sx={{ ...fieldSx, gridColumn: '1 / -1' }}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setCreateClassOpen(false)} sx={{ ...buttonSx, color: '#657483' }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={classSaving} sx={{ ...buttonSx, bgcolor: '#e53935', '&:hover': { bgcolor: '#c62828' } }}>
              {classSaving ? 'Creating...' : 'Create class'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={proposeDialogOpen} onClose={() => setProposeDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 950, color: '#17212b' }}>Propose new booking time</DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#fbfcfd' }}>
          {proposingError && <Alert severity="error" sx={{ mb: 2 }}>{proposingError}</Alert>}
          <Box sx={{ display: 'grid', gap: 2, mt: 1 }}>
            <TextField
              label="New date"
              type="date"
              value={proposedDate}
              onChange={(event) => setProposedDate(event.target.value)}
              fullWidth
              sx={fieldSx}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="New time"
              type="time"
              value={proposedTime}
              onChange={(event) => setProposedTime(event.target.value)}
              fullWidth
              sx={fieldSx}
              InputLabelProps={{ shrink: true }}
            />
            <Typography sx={{ color: '#657483', fontSize: 14 }}>
              The client will be notified about this proposed time and can accept or reject it.
            </Typography>
          </Box>
        </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setProposeDialogOpen(false)} sx={{ ...buttonSx, color: '#657483' }}>Cancel</Button>
          <Button onClick={handleProposedTimeSubmit} variant="contained" sx={{ ...buttonSx, bgcolor: '#e53935', '&:hover': { bgcolor: '#c62828' } }}>
            Propose time
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={availabilityDialogOpen} onClose={() => setAvailabilityDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 950, color: '#17212b' }}>Set availability</DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#fbfcfd' }}>
          {availabilityError && <Alert severity="error" sx={{ mb: 2 }}>{availabilityError}</Alert>}
          <Typography sx={{ color: '#657483', mb: 2 }}>
            Pick a date from the calendar and tap the time slots you want clients to see for that day.
          </Typography>
          {availabilityTemplate.length > 0 && (
            <Alert severity="info" sx={{ mb: 2 }}>
              A recurring future schedule is active. Use "Apply to future days" to change it, or edit a single date to make a one-day override.
            </Alert>
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px 1fr' }, gap: 2 }}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <Paper elevation={0} sx={{ border: '1px solid #e4eaf0', borderRadius: 2, p: 1.5, bgcolor: '#fff' }}>
                <DateCalendar
                  value={availabilityDate}
                  onChange={handleAvailabilityDateChange}
                  disablePast={false}
                  sx={{
                    width: '100%',
                    '& .MuiPickersDay-root.Mui-selected': {
                      bgcolor: '#e53935',
                    },
                  }}
                />
              </Paper>
            </LocalizationProvider>

            <Stack spacing={2}>
              <Paper elevation={0} sx={{ border: '1px solid #e4eaf0', borderRadius: 2, p: 2, bgcolor: '#fff' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                  <Box>
                    <Typography sx={{ fontWeight: 950, color: '#17212b' }}>
                      {formatAvailabilityDateLabel(availabilityDate.format('YYYY-MM-DD'))}
                    </Typography>
                    <Typography sx={{ color: '#657483', fontSize: 14 }}>
                      {availabilitySelection.length ? 'Selected slots will be bookable' : 'No slots selected for this day'}
                    </Typography>
                  </Box>
                  <Chip
                    label={`${availabilitySelection.length} slots`}
                    sx={{ bgcolor: '#fff1f1', color: '#e53935', fontWeight: 900 }}
                  />
                </Stack>

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1.1, mt: 2 }}>
                  {availabilitySlotOptions.map((slot) => {
                    const selected = availabilitySelection.includes(slot);
                    return (
                      <Chip
                        key={slot}
                        label={slot}
                        onClick={() => handleToggleAvailabilitySlot(slot)}
                        clickable
                        sx={{
                          justifyContent: 'center',
                          bgcolor: selected ? '#e53935' : '#f5f8fb',
                          color: selected ? '#fff' : '#17212b',
                          fontWeight: 800,
                          border: '1px solid',
                          borderColor: selected ? '#e53935' : '#d8e1e9',
                          '&:hover': {
                            bgcolor: selected ? '#c62828' : '#eef3f7',
                          },
                        }}
                      />
                    );
                  })}
                </Box>
              </Paper>

              <Paper elevation={0} sx={{ border: '1px solid #e4eaf0', borderRadius: 2, p: 2, bgcolor: '#fff' }}>
                <Typography sx={{ fontWeight: 950, color: '#17212b', mb: 1.2 }}>Saved dates</Typography>
                {savedAvailabilityDates.length ? (
                  <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
                    {savedAvailabilityDates.map((dateKey) => {
                      const selected = dateKey === availabilityDate.format('YYYY-MM-DD');
                      return (
                        <Chip
                          key={dateKey}
                          label={formatAvailabilityDateLabel(dateKey)}
                          onClick={() => handleAvailabilityDateChange(dayjs(dateKey))}
                          clickable
                          sx={{
                            bgcolor: selected ? '#fff1f1' : '#f5f8fb',
                            color: selected ? '#e53935' : '#17212b',
                            border: '1px solid',
                            borderColor: selected ? '#e53935' : '#d8e1e9',
                            fontWeight: 800,
                          }}
                        />
                      );
                    })}
                  </Stack>
                ) : (
                  <Typography sx={{ color: '#657483' }}>
                    Save a day to start building your bookable availability.
                  </Typography>
                )}
              </Paper>
            </Stack>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setAvailabilitySelection([])}
            sx={{ ...buttonSx, color: '#657483' }}
          >
            Clear day
          </Button>
          <Button
            onClick={() => setAvailabilityDialogOpen(false)}
            sx={{ ...buttonSx, color: '#657483' }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => handleSaveAvailability(false)}
            variant="outlined"
            disabled={availabilitySaving}
            sx={{ ...buttonSx, borderColor: '#d7e0e8', color: '#17212b', '&:hover': { borderColor: '#e53935', bgcolor: '#fff5f5' } }}
          >
            {availabilitySaving ? 'Saving...' : 'Save this day'}
          </Button>
          <Button
            onClick={() => handleSaveAvailability(true)}
            variant="contained"
            disabled={availabilitySaving}
            sx={{ ...buttonSx, bgcolor: '#e53935', '&:hover': { bgcolor: '#c62828' } }}
          >
            {availabilitySaving ? 'Saving...' : 'Apply to future days'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(participantDialogClass)} onClose={handleCloseParticipants} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 950, color: '#17212b' }}>
          Class participants
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: '#fbfcfd' }}>
          <Stack spacing={0.7} sx={{ mb: 2 }}>
            <Typography sx={{ fontWeight: 950, color: '#17212b', fontSize: 18 }}>
              {participantDialogClass?.title || 'Class'}
            </Typography>
            <Typography sx={{ color: '#657483' }}>
              {(participantDialogClass?.currentParticipants || 0)} of {participantDialogClass?.maxParticipants || 0} spots booked
            </Typography>
          </Stack>
          {participantDialogClass?.participants?.length ? (
            <Stack spacing={1}>
              {participantDialogClass.participants.map((participant, index) => {
                const name = participant.user?.name || participant.name || `Participant ${index + 1}`;
                return (
                  <Paper
                    key={participant.user?._id || participant.user || `${participantDialogClass._id}-${index}`}
                    elevation={0}
                    sx={{ border: '1px solid #e4eaf0', borderRadius: 1.5, p: 1.4, bgcolor: '#fff' }}
                  >
                    <Stack direction="row" spacing={1.2} alignItems="center">
                      <Avatar sx={{ bgcolor: '#e53935', width: 40, height: 40, fontWeight: 950 }}>
                        {getInitials(name)}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 950, color: '#17212b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {name}
                        </Typography>
                        <Typography sx={{ color: '#657483', fontSize: 13 }}>
                          Joined {formatDate(participant.joinedAt)}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          ) : (
            <EmptyState
              icon={<GroupOutlinedIcon />}
              title="No participants yet"
              body="When clients join this class, their names will appear here."
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseParticipants} sx={{ ...buttonSx, color: '#657483' }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default TrainerDashboard;
