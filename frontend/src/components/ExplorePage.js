import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	Container, Box, Typography, Grid, Paper, Button, TextField, MenuItem, Card, CardContent, CardMedia, Chip, Modal, Divider, Stack, Dialog, DialogTitle, DialogContent, DialogActions, Alert, Snackbar
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import SearchIcon from '@mui/icons-material/Search';
import Header from './Header';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import { useAuth } from './AuthContext';
import axios from 'axios';

const locations = [
	'Lebanon', 'Beirut', 'Tripoli', 'Tyre', 'Sidon', 'Jounieh'
];
const gyms = [
	'FitZone', 'PowerHouse', 'Iron Gym', 'BodyLab', 'Anytime Fitness', 'Golds Gym'
];
const classCategories = [
	{ label: 'Weight Loss', icon: '🔥' },
	{ label: 'Strength Training', icon: '💪' },
	{ label: 'Yoga', icon: '🧘' },
	{ label: 'Meditation', icon: '🧘‍♂️' },
	{ label: 'Boxing', icon: '🥊' },
	{ label: 'HIIT', icon: '🏃' },
	{ label: 'Pilates', icon: '🤸' },
	{ label: 'Rehabilitation', icon: '🦵' },
	{ label: 'Cardio', icon: '❤️' },
	{ label: 'CrossFit', icon: '🏋️' },
];

const HEADER_HEIGHT = { xs: 56, sm: 64 };
const DEFAULT_CLASS_IMAGE = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&h=300&fit=crop';

function formatClassDate(dateString) {
	if (!dateString) return '';
	const date = new Date(dateString);
	return date.toLocaleString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: true,
	});
}

function getTrainerName(cls) {
	const trainer = cls?.trainer;
	if (!trainer) return 'Trainer';
	if (typeof trainer === 'string') return trainer;
	return trainer.name || trainer.user?.name || 'Trainer';
}

function getClassImage(cls) {
	return cls?.classImage || cls?.image || DEFAULT_CLASS_IMAGE;
}

function getSpotsLeft(cls) {
	const maxParticipants = Number(cls?.maxParticipants) || 0;
	const currentParticipants = Number(cls?.currentParticipants) || 0;
	return Math.max(maxParticipants - currentParticipants, 0);
}

const ExplorePage = () => {
	const navigate = useNavigate();
	const { user } = useAuth();
	const [filters, setFilters] = useState({
		search: '',
		location: '',
		category: '',
		date: '',
		time: '',
		gym: '',
	});
	const [activeCategory, setActiveCategory] = useState('');
	const [classes, setClasses] = useState([]);
	const [selectedClass, setSelectedClass] = useState(null);
	const [loginPromptOpen, setLoginPromptOpen] = useState(false);
	const [bookingModalOpen, setBookingModalOpen] = useState(false);
	const [selectedClassForBooking, setSelectedClassForBooking] = useState(null);
	const [bookingLoading, setBookingLoading] = useState(false);
	const [bookingError, setBookingError] = useState('');
	const [bookingNotice, setBookingNotice] = useState({ open: false, severity: 'success', message: '' });

	useEffect(() => {
		const fetchClasses = async () => {
			try {
				const res = await fetch('http://localhost:5000/api/classes');
				const data = await res.json();
				// Ensure data is an array, default to empty array if not
				setClasses(Array.isArray(data) ? data : []);
			} catch (err) {
				console.error('Failed to fetch classes:', err);
				setClasses([]);
			}
		};
		fetchClasses();
	}, []);

	const handleFilterChange = (field, value) => {
		setFilters((prev) => ({ ...prev, [field]: value }));
		if (field === 'category') setActiveCategory(value);
	};
	const handleOpenClass = (cls) => setSelectedClass(cls);
	const handleCloseClass = () => setSelectedClass(null);

	const handleDMTrainer = (cls) => {
		if (!user) {
			setLoginPromptOpen(true);
			return;
		}
		const trainerData = cls?.trainer || {};
		const trainerName = typeof trainerData === 'string' ? trainerData : (trainerData.name || trainerData.user?.name || 'Trainer');
		const trainerId = typeof trainerData === 'string' ? trainerData : (trainerData._id || trainerData.id || trainerData.user?._id);

		navigate('/messages', {
			state: {
				from: '/classes',
				trainerId: trainerId,
				trainerName: trainerName
			}
		});
	};

	const handleBookSpot = (cls) => {
		if (!user) {
			setLoginPromptOpen(true);
			return;
		}
		setBookingError('');
		setSelectedClassForBooking(cls);
		setBookingModalOpen(true);
	};

	const now = new Date();
	const normalizedSearch = filters.search.trim().toLowerCase();
	const filteredClasses = classes
		.filter(cls => (!cls.date || new Date(cls.date) >= now) && (!cls.status || cls.status === 'active'))
		.filter(cls =>
			(!normalizedSearch || [
				cls.title,
				cls.category,
				cls.gym,
				cls.location,
				getTrainerName(cls),
			].filter(Boolean).join(' ').toLowerCase().includes(normalizedSearch)) &&
			(!filters.location || cls.location === filters.location) &&
			(!filters.category || cls.category === filters.category) &&
			(!filters.date || new Date(cls.date).toISOString().slice(0,10) === filters.date) &&
			(!filters.time || (cls.date && dayjs(cls.date).format('HH:mm') === filters.time)) &&
			(!filters.gym || (cls.gym && cls.gym === filters.gym))
		);

	return (
		<LocalizationProvider dateAdapter={AdapterDayjs}>
			<>
				<Header />
				<Box sx={{ height: HEADER_HEIGHT }} />
				{/* HERO SECTION */}
			<Box sx={{
				minHeight: { xs: 420, md: 520 },
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				position: 'relative',
				background: `linear-gradient(rgba(30,30,30,0.55), rgba(30,30,30,0.55)), url('/gym-bg.jpg') center/cover no-repeat`,
				mb: { xs: 8, md: 10 },
			}}>
				<Container maxWidth={false} sx={{ zIndex: 2, py: { xs: 5, md: 8 } }}>
					<Box sx={{ textAlign: 'center', color: '#fff', mb: 4 }}>
						<Typography variant="h2" sx={{ fontWeight: 800, fontSize: { xs: '2.4rem', sm: '3.5rem' }, mb: 1.5, letterSpacing: '-1px', lineHeight: 1.1 }}>
							Explore Classes
						</Typography>
						<Typography variant="h5" sx={{ fontWeight: 400, color: 'rgba(255,255,255,0.92)', mb: 2, fontSize: { xs: '1.1rem', sm: '1.35rem' } }}>
							Find and book your next group class
						</Typography>
					</Box>
					{/* SEARCH/FILTER BOX */}
					<Paper elevation={3} sx={{
						p: { xs: 2.5, sm: 3.5 },
						borderRadius: 3,
						maxWidth: '95%', // Allow box to fit all elements
						mx: 'auto',
						background: 'rgba(255,255,255,0.97)',
						display: 'flex',
						flexDirection: { xs: 'column', sm: 'row' },
						alignItems: 'center',
						flexWrap: 'nowrap',
						gap: 2,
						boxShadow: '0 2px 12px rgba(229,57,53,0.08)',
						transition: 'box-shadow 0.25s',
					}}>
						<TextField
							size="small"
							placeholder="Search classes..."
							value={filters.search || ''}
							onChange={(e) => handleFilterChange('search', e.target.value)}
							InputProps={{ startAdornment: <SearchIcon sx={{ color: '#e53935', mr: 1 }} /> }}
							sx={{ flex: 1.1, minWidth: 160 }}
						/>
						<TextField
							select
							size="small"
							label="Location"
							value={filters.location}
							onChange={(e) => handleFilterChange('location', e.target.value)}
							InputProps={{
								startAdornment: <LocationOnIcon sx={{ color: '#e53935', mr: 1, fontSize: 18 }} />
							}}
							sx={{ flex: 1.1, minWidth: 140 }}
						>
							<MenuItem value="">None</MenuItem>
							{locations.map((loc) => (
								<MenuItem key={loc} value={loc}>{loc}</MenuItem>
							))}
						</TextField>
						<TextField
							select
							size="small"
							label="Category"
							value={filters.category}
							onChange={(e) => handleFilterChange('category', e.target.value)}
							InputProps={{
								startAdornment: <LocalOfferIcon sx={{ color: '#e53935', mr: 1, fontSize: 18 }} />
							}}
							sx={{ flex: 1.1, minWidth: 140 }}
						>
							<MenuItem value="">None</MenuItem>
							{classCategories.map((cat) => (
								<MenuItem key={cat.label} value={cat.label}>{cat.label}</MenuItem>
							))}
						</TextField>
						<TextField
							select
							size="small"
							label="Gym"
							value={filters.gym}
							onChange={(e) => handleFilterChange('gym', e.target.value)}
							InputProps={{
								startAdornment: <FitnessCenterIcon sx={{ color: '#e53935', mr: 1, fontSize: 18 }} />
							}}
							sx={{ flex: 1, minWidth: 130 }}
						>
							<MenuItem value="">None</MenuItem>
							{gyms.map((gym) => (
								<MenuItem key={gym} value={gym}>{gym}</MenuItem>
							))}
						</TextField>
						<DatePicker
							label="Date"
							value={filters.date ? dayjs(filters.date) : null}
							onChange={(newDate) => {
								if (newDate) {
									handleFilterChange('date', newDate.format('YYYY-MM-DD'));
								} else {
									handleFilterChange('date', '');
								}
							}}
							slotProps={{
								textField: {
									size: 'small',
									sx: {
										flex: 1.2,
										minWidth: 160,
										'& .MuiOutlinedInput-input': {
											color: filters.date ? '#e53935' : 'inherit',
											fontWeight: filters.date ? 600 : 400
										}
									}
								},
								layout: {
									sx: {
										'& .MuiDateCalendar-root': {
											width: 320
										}
									}
								}
							}}
							sx={{
								'& .MuiOutlinedInput-root': {
									borderRadius: 1
								}
							}}
						/>
						<TimePicker
							label="Hour"
							value={filters.time ? dayjs(`2024-01-01 ${filters.time}`) : null}
							onChange={(newTime) => {
								if (newTime) {
									handleFilterChange('time', newTime.format('HH:mm'));
								} else {
									handleFilterChange('time', '');
								}
							}}
							slotProps={{
								textField: {
									size: 'small',
									sx: {
										flex: 0.9,
										minWidth: 110,
										'& .MuiOutlinedInput-input': {
											color: filters.time ? '#e53935' : 'inherit',
											fontWeight: filters.time ? 600 : 400
										}
									}
								}
							}}
						/>
					</Paper>
				</Container>
			</Box>
			<Box
				sx={{
					minHeight: '100vh',
					pt: 2,
					background: 'none',
				}}
			>
				<Container maxWidth="lg" sx={{ mt: 2, mb: 2 }}>
					{/* Quick Category Buttons */}
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center', mb: 3 }}>
						{classCategories.map((cat) => (
							<Chip
								key={cat.label}
								label={<span style={{ fontSize: '1rem', fontWeight: 500 }}>{cat.icon} {cat.label}</span>}
								color={activeCategory === cat.label ? 'error' : 'default'}
								variant={activeCategory === cat.label ? 'filled' : 'outlined'}
								onClick={() => handleFilterChange('category', cat.label)}
								sx={{
									backgroundColor: activeCategory === cat.label ? '#e53935' : '#fff',
									color: activeCategory === cat.label ? '#fff' : '#e53935',
									borderColor: '#e53935',
									borderWidth: 2,
									borderRadius: 2,
									px: 2,
									py: 0.5,
									cursor: 'pointer',
									'&:hover': {
										backgroundColor: '#e53935',
										color: '#fff',
									},
								}}
							/>
						))}
					</Box>

					{/* Featured/Upcoming Classes Section */}
					<Typography variant="h4" sx={{ fontWeight: 'bold', color: '#e53935', mb: 3, textAlign: 'center' }}>
						Upcoming Classes
					</Typography>
					<Grid container spacing={3}>
						{filteredClasses.length === 0 ? (
							<Grid item xs={12}>
								<Paper sx={{ p: 4, textAlign: 'center', color: '#888', background: '#fff' }}>
									<Typography variant="h6" sx={{ mb: 1 }}>
										No classes found.
									</Typography>
									<Typography variant="body2">
										Try adjusting your filters or check back later for new classes!
									</Typography>
								</Paper>
							</Grid>
						) : (
							filteredClasses.map((cls) => (
								<Grid item xs={12} sm={6} md={4} key={cls._id || cls.id || `${cls.title}-${cls.date}`}>
									<Card
										sx={{
											height: '100%',
											display: 'flex',
											flexDirection: 'column',
											borderRadius: 3,
											boxShadow: '0 4px 24px rgba(229,57,53,0.08)',
											transition: 'transform 0.2s, box-shadow 0.2s',
											cursor: 'pointer',
											'&:hover': {
												transform: 'translateY(-6px) scale(1.03)',
												boxShadow: '0 8px 32px rgba(229,57,53,0.16)',
											},
										}}
										onClick={() => handleOpenClass(cls)}
									>
										<CardMedia
											component="img"
											height="180"
											image={getClassImage(cls)}
											alt={cls.title}
											sx={{ objectFit: 'cover' }}
										/>
										<CardContent sx={{ flexGrow: 1 }}>
											<Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
												{cls.title}
											</Typography>
											<Typography variant="body2" sx={{ color: '#e53935', fontWeight: 500, mb: 0.5 }}>
												{cls.category} • {cls.gym}
											</Typography>
											<Typography variant="body2" sx={{ color: '#555', mb: 0.5 }}>
												Trainer: {getTrainerName(cls)}
											</Typography>
											<Typography variant="body2" sx={{ color: '#555', mb: 0.5 }}>
												<LocationOnIcon sx={{ fontSize: 16, verticalAlign: 'middle', mr: 0.5 }} />
												{cls.location}
											</Typography>
											<Typography variant="body2" sx={{ color: '#555', mb: 0.5 }}>
												<CalendarTodayIcon sx={{ fontSize: 16, verticalAlign: 'middle', mr: 0.5 }} />
												{formatClassDate(cls.date)}
											</Typography>
											<Typography variant="body2" sx={{ color: '#888', mb: 0.5 }}>
												{getSpotsLeft(cls)} spots left
											</Typography>
											<Typography variant="body2" sx={{ color: '#888', mb: 0.5 }}>
												{cls.price ? `$${cls.price}` : 'Free'}{cls.rating ? ` - ${Number(cls.rating).toFixed(1)} rating` : ''}
											</Typography>
											<Button
												variant="contained"
												color="error"
												fullWidth
												sx={{ mt: 1, fontWeight: 'bold', borderRadius: 2 }}
											>
												Book Spot
											</Button>
										</CardContent>
									</Card>
								</Grid>
							))
						)}
					</Grid>
					{/* Modal for class details */}
					<Modal open={!!selectedClass} onClose={handleCloseClass} aria-labelledby="class-details-modal" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
						<Box sx={{ bgcolor: '#fff', borderRadius: 4, boxShadow: 24, p: 4, minWidth: 340, maxWidth: 420, outline: 'none' }}>
							{selectedClass && (
								<>
									<img src={getClassImage(selectedClass)} alt={selectedClass.title} style={{ width: '100%', borderRadius: 8, marginBottom: 16, objectFit: 'cover', maxHeight: 180 }} />
									<Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1, color: '#e53935' }}>{selectedClass.title}</Typography>
									<Typography variant="subtitle1" sx={{ mb: 1 }}>{selectedClass.category} • {selectedClass.gym}</Typography>
									<Divider sx={{ mb: 2 }} />
									<Stack spacing={1}>
										<Typography variant="body2"><b>Trainer:</b> {getTrainerName(selectedClass)}</Typography>
										<Typography variant="body2"><b>Location:</b> {selectedClass.location}</Typography>
										<Typography variant="body2"><b>Date & Time:</b> {formatClassDate(selectedClass.date)}</Typography>
										<Typography variant="body2"><b>Spots Left:</b> {getSpotsLeft(selectedClass)}</Typography>
										<Typography variant="body2"><b>Price:</b> {selectedClass.price ? `$${selectedClass.price}` : 'Free'}</Typography>
										<Typography variant="body2"><b>Rating:</b> {selectedClass.rating ? Number(selectedClass.rating).toFixed(1) : 'Not rated yet'}</Typography>
										{selectedClass.description && <Typography variant="body2" sx={{ mt: 1 }}><b>Description:</b> {selectedClass.description}</Typography>}
									</Stack>
									<Divider sx={{ my: 2 }} />
									<Button
										variant="contained"
										sx={{ background: '#e53935', color: '#fff', fontWeight: 'bold', borderRadius: 2, mb: 1 }}
										fullWidth
										onClick={() => {
											handleCloseClass();
											handleBookSpot(selectedClass);
										}}
									>
										Book Spot
									</Button>
									<Button
										variant="outlined"
										sx={{ color: '#e53935', borderColor: '#e53935', fontWeight: 'bold', borderRadius: 2 }}
										fullWidth
										onClick={() => {
											handleCloseClass();
											handleDMTrainer(selectedClass);
										}}
									>
										DM Trainer
									</Button>
								</>
							)}
						</Box>
					</Modal>

					{/* Login Prompt Dialog */}
					<Dialog open={loginPromptOpen} onClose={() => setLoginPromptOpen(false)}>
						<DialogTitle sx={{ fontWeight: 'bold', color: '#e53935' }}>Sign In Required</DialogTitle>
						<DialogContent>
							<Typography variant="body2" sx={{ mt: 1 }}>
								You need to sign in to message trainers or book classes. Please log in to continue.
							</Typography>
						</DialogContent>
						<DialogActions>
							<Button onClick={() => setLoginPromptOpen(false)} variant="outlined" sx={{ borderColor: '#e53935', color: '#e53935' }}>
								Cancel
							</Button>
							<Button onClick={() => {
								setLoginPromptOpen(false);
								navigate('/login');
							}} variant="contained" sx={{ background: '#e53935', color: '#fff' }}>
								Go to Login
							</Button>
						</DialogActions>
					</Dialog>

					{/* Class Booking Modal */}
					<Dialog open={bookingModalOpen} onClose={() => {
						setBookingModalOpen(false);
						setSelectedClassForBooking(null);
					}} maxWidth="sm" fullWidth>
						<DialogTitle sx={{ fontWeight: 'bold', color: '#e53935' }}>
							Book {selectedClassForBooking?.title}
						</DialogTitle>
						<DialogContent>
							<Box sx={{ mt: 2 }}>
								<Alert severity="info" sx={{ mb: 2 }}>
									<Typography variant="body2">
										Class: <b>{selectedClassForBooking?.title}</b>
									</Typography>
									<Typography variant="body2">
										Date & Time: <b>{selectedClassForBooking && formatClassDate(selectedClassForBooking.date)}</b>
									</Typography>
									<Typography variant="body2">
										Price: <b>${selectedClassForBooking?.price || 'Free'}</b>
									</Typography>
								</Alert>
								{bookingError && (
									<Alert severity="error" sx={{ mb: 2 }}>
										{bookingError}
									</Alert>
								)}
								<Typography variant="body2" sx={{ mb: 2, color: '#555' }}>
									Confirm your booking for this class. Your trainer will send you additional details.
								</Typography>
							</Box>
						</DialogContent>
						<DialogActions>
							<Button
								onClick={() => {
									setBookingModalOpen(false);
									setSelectedClassForBooking(null);
									setBookingError('');
								}}
								variant="outlined"
								sx={{ borderColor: '#e53935', color: '#e53935' }}
								disabled={bookingLoading}
							>
								Cancel
							</Button>
							<Button
								onClick={async () => {
									if (!selectedClassForBooking) return;
									setBookingLoading(true);
									setBookingError('');
									try {
										const token = localStorage.getItem('token');
										const response = await axios.post(
											`http://localhost:5000/api/classes/${selectedClassForBooking._id}/join`,
											{},
											{ headers: { 'x-auth-token': token } }
										);
										// Update the classes list with the new participant count
										setClasses(classes.map(cls =>
											cls._id === selectedClassForBooking._id ? response.data : cls
										));
										setBookingModalOpen(false);
										setSelectedClassForBooking(null);
										setBookingNotice({
											open: true,
											severity: 'success',
											message: `You're booked for ${selectedClassForBooking.title}. You can view it in My Bookings.`,
										});
									} catch (err) {
										const message = err.response?.data?.msg || 'We could not book this class. Please try again.';
										setBookingError(message);
										setBookingNotice({
											open: true,
											severity: 'error',
											message,
										});
									} finally {
										setBookingLoading(false);
									}
								}}
								variant="contained"
								sx={{ background: '#e53935', color: '#fff' }}
								disabled={bookingLoading}
							>
								{bookingLoading ? 'Booking...' : 'Confirm Booking'}
							</Button>
						</DialogActions>
					</Dialog>
					<Snackbar
						open={bookingNotice.open}
						autoHideDuration={4500}
						onClose={() => setBookingNotice((prev) => ({ ...prev, open: false }))}
						anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
					>
						<Alert
							severity={bookingNotice.severity}
							onClose={() => setBookingNotice((prev) => ({ ...prev, open: false }))}
							sx={{ width: '100%', boxShadow: '0 12px 30px rgba(23, 33, 43, 0.16)' }}
						>
							{bookingNotice.message}
						</Alert>
					</Snackbar>
				</Container>
			</Box>
			</>
		</LocalizationProvider>
	);
};

export default ExplorePage;
