import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import FacebookOutlinedIcon from '@mui/icons-material/FacebookOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import KeyboardArrowDownOutlinedIcon from '@mui/icons-material/KeyboardArrowDownOutlined';
import KeyboardArrowUpOutlinedIcon from '@mui/icons-material/KeyboardArrowUpOutlined';
import InstagramIcon from '@mui/icons-material/Instagram';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const specialtiesList = [
  'Strength Training', 'Cardio', 'Yoga', 'Pilates', 'HIIT', 'Weight Loss', 'CrossFit', 'Boxing', 'Rehabilitation', 'Nutrition Coaching',
  'Bodybuilding', 'Endurance', 'Mobility', 'Stretching', 'Aerobics', 'TRX', 'Functional Training', 'Powerlifting', 'Zumba', 'Martial Arts',
];

const currencies = ['USD', 'EUR', 'GBP', 'LBP', 'AED', 'SAR'];
const phoneCodes = ['+961', '+1', '+44', '+33', '+49', '+971', '+966', '+20', '+90', '+34', '+39', '+7', '+86', '+91', '+61', '+81', '+82', '+974', '+973', '+962', '+965', '+968', '+964', '+63', '+66', '+62', '+880', '+92', '+94', '+48', '+351', '+358', '+46', '+47', '+31', '+32', '+41', '+43', '+420', '+421', '+36', '+40'];
const countries = ['Lebanon', 'USA', 'UK', 'France', 'Germany', 'UAE', 'KSA', 'Other'];
const DRAFT_KEY = 'trainerPortalRegisterDraftV2';
const MIN_ABOUT_LENGTH = 80;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const certificateExtRegex = /\.(pdf|jpe?g|png)$/i;

const sectionIds = ['account', 'profile', 'services', 'location', 'credentials'];
const sidebarSteps = [
  { id: 'account', label: 'Account details' },
  { id: 'profile', label: 'Profile' },
  { id: 'services', label: 'Services and pricing' },
  { id: 'location', label: 'Location' },
  { id: 'credentials', label: 'Links and credentials' },
];

const defaultForm = {
  firstName: '',
  lastName: '',
  website: '',
  gymName: '',
  isIndependentTrainer: false,
  displayName: '',
  email: '',
  hideEmail: false,
  phoneCode: '',
  phone: '',
  hidePhone: false,
  password: '',
  confirmPassword: '',
  currency: '',
  minCharge: '',
  bio: '',
  specialties: [],
  country: '',
  area: '',
  city: '',
  street: '',
  building: '',
  floor: '',
  facebook: '',
  instagram: '',
  agreePrivacy: false,
  agreeTerms: false,
};

const fieldSx = {
  width: '100%',
  '& .MuiOutlinedInput-root': {
    borderRadius: 1.2,
    backgroundColor: '#fff',
    minHeight: 56,
    '& fieldset': { borderColor: '#d9e1e8' },
    '&:hover fieldset': { borderColor: '#aebbc7' },
    '&.Mui-focused fieldset': { borderColor: '#e53935', borderWidth: 1.5 },
  },
  '& .MuiInputLabel-root': {
    color: '#60707f',
    fontWeight: 500,
  },
};

const sectionSx = {
  py: { xs: 3, md: 3.75 },
  borderTop: '1px solid #e8edf2',
};

const uploadPanelSx = {
  minHeight: 174,
  height: '100%',
  width: '100%',
  minWidth: 0,
  px: 2.5,
  py: 2.25,
  borderRadius: 1.2,
  border: '1.5px dashed #c9d3dc',
  backgroundColor: '#fbfdff',
  color: '#17212b',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  transition: 'border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease',
  '&:hover': {
    borderColor: '#e53935',
    backgroundColor: '#fff7f7',
    boxShadow: '0 10px 22px rgba(229, 57, 53, 0.08)',
  },
};

const formGridSx = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    sm: 'repeat(2, minmax(0, 1fr))',
    md: 'repeat(12, minmax(0, 1fr))',
  },
  gap: { xs: 1.6, md: 2 },
  alignItems: 'start',
};

const spanSx = (sm = 1, md = 6) => ({
  gridColumn: {
    xs: '1 / -1',
    sm: `span ${sm}`,
    md: `span ${md}`,
  },
});

const fullSpanSx = {
  gridColumn: '1 / -1',
};

const compactCheckSx = {
  mt: 0.65,
  ml: 0,
  color: '#5f6f7e',
  '& .MuiFormControlLabel-label': { fontSize: '0.86rem', fontWeight: 600 },
  '& .MuiCheckbox-root': { p: 0.65, ml: -0.65 },
};

const specialtyPanelSx = {
  ...fullSpanSx,
  borderRadius: 1.4,
  border: '1px solid #e1e8ee',
  backgroundColor: '#fbfcfd',
  p: { xs: 1.6, md: 2 },
};

function SectionHeader({ number, title, subtitle }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '36px minmax(0, 1fr)',
        columnGap: 1.45,
        alignItems: 'start',
        mb: 2.5,
      }}
    >
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: '50%',
          bgcolor: '#e53935',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 14,
          fontWeight: 900,
          flexShrink: 0,
          boxShadow: '0 8px 18px rgba(229, 57, 53, 0.22)',
        }}
      >
        {number}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h6" sx={{ fontWeight: 900, color: '#15202b', lineHeight: 1.2 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ color: '#657483', mt: 0.65, fontSize: '0.96rem', lineHeight: 1.55 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function FieldCluster({ title, detail, children, sx }) {
  return (
    <Box sx={{ ...specialtyPanelSx, ...sx }}>
      {(title || detail) && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={0.75}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          sx={{ mb: 1.35 }}
        >
          <Box>
            {title && <Typography sx={{ fontWeight: 900, color: '#17212b' }}>{title}</Typography>}
            {detail && <Typography variant="body2" sx={{ color: '#6c7a87', mt: 0.25 }}>{detail}</Typography>}
          </Box>
        </Stack>
      )}
      {children}
    </Box>
  );
}

function FieldCell({ children, sm = 1, md = 6, sx }) {
  return (
    <Box sx={{ ...spanSx(sm, md), minWidth: 0, ...sx }}>
      {children}
    </Box>
  );
}

function SelectedCount({ count }) {
  return (
    <Box
      sx={{
        px: 1.1,
        py: 0.45,
        borderRadius: 999,
        bgcolor: count ? '#ffebee' : '#eef3f7',
        color: count ? '#c62828' : '#62717f',
        fontWeight: 900,
        fontSize: '0.78rem',
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      {count} selected
    </Box>
  );
}

function PanelHeading({ title, detail, action }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      alignItems={{ xs: 'flex-start', sm: 'center' }}
      justifyContent="space-between"
      sx={{ mb: 1.5 }}
    >
      <Box>
        <Typography sx={{ fontWeight: 900, color: '#17212b' }}>{title}</Typography>
        {detail && <Typography variant="body2" sx={{ color: '#6c7a87', mt: 0.25 }}>{detail}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}

function SpecialtyChip({ label, selected, onClick }) {
  return (
    <Chip
      label={label}
      onClick={onClick}
      sx={{
        minHeight: 38,
        borderRadius: 1.2,
        border: selected ? '1px solid #e53935' : '1px solid #d7e0e8',
        bgcolor: selected ? '#fff1f1' : '#fff',
        color: selected ? '#c62828' : '#33404c',
        fontWeight: 800,
        px: 0.35,
        '& .MuiChip-label': {
          px: 1.15,
          whiteSpace: 'normal',
        },
        '&:hover': {
          bgcolor: selected ? '#ffe6e6' : '#f7fafc',
          borderColor: selected ? '#d32f2f' : '#bcc9d4',
        },
      }}
    />
  );
}

function UploadPanel({
  id,
  title,
  detail,
  accept,
  multiple,
  onChange,
  error,
  required,
  describedBy,
}) {
  const openPicker = () => {
    const input = document.getElementById(id);
    if (input) input.click();
  };

  return (
    <Box>
      <Box
        component="label"
        htmlFor={id}
        tabIndex={0}
        role="button"
        aria-describedby={describedBy}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openPicker();
          }
        }}
        sx={{
          ...uploadPanelSx,
          borderColor: error ? '#d32f2f' : uploadPanelSx.border,
          backgroundColor: error ? '#fff6f6' : uploadPanelSx.backgroundColor,
        }}
      >
        <CloudUploadIcon sx={{ color: '#e53935', fontSize: 40, mb: 1 }} />
        <Typography sx={{ fontWeight: 900, mb: 0.4, color: '#15202b' }}>
          {title} {required ? '*' : ''}
        </Typography>
        <Typography variant="body2" sx={{ color: '#75818b' }}>{detail}</Typography>
        <input id={id} type="file" accept={accept} multiple={multiple} hidden onChange={onChange} />
      </Box>
      {error && (
        <Typography id={describedBy} variant="caption" sx={{ color: '#d32f2f', mt: 0.8, display: 'block', fontWeight: 700 }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}

function FormGrid({ children }) {
  return <Box sx={formGridSx}>{children}</Box>;
}

function getApiErrorMessage(err, fallback) {
  if (err.response?.data?.msg) return err.response.data.msg;
  if (err.response?.data?.error) return err.response.data.error;
  if (err.request) {
    return 'Cannot reach the backend server at http://localhost:5000. Start the backend, then try again.';
  }
  return fallback;
}

function buildCompletionChecks(form, profileImg, certificates) {
  return [
    Boolean(form.firstName.trim()),
    Boolean(form.lastName.trim()),
    Boolean(form.email.trim()) && emailRegex.test(form.email.trim()),
    Boolean(form.password) && strongPasswordRegex.test(form.password),
    Boolean(form.confirmPassword) && form.confirmPassword === form.password,
    Boolean(form.displayName.trim()),
    Boolean(form.gymName.trim()),
    Boolean(profileImg),
    form.bio.trim().length >= MIN_ABOUT_LENGTH,
    Boolean(form.currency),
    Number(form.minCharge) > 0,
    form.specialties.length > 0,
    Boolean(form.country),
    Boolean(form.city.trim()),
    Boolean(form.area.trim()),
    certificates.length > 0,
    Boolean(form.agreePrivacy),
    Boolean(form.agreeTerms),
  ];
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

const TrainerPortalRegister = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileImg, setProfileImg] = useState(null);
  const [coverImg, setCoverImg] = useState(null);
  const [profilePreview, setProfilePreview] = useState('');
  const [coverPreview, setCoverPreview] = useState('');
  const [form, setForm] = useState(defaultForm);
  const [showAllSpecialties, setShowAllSpecialties] = useState(false);
  const [certificates, setCertificates] = useState([]);
  const [showSignup, setShowSignup] = useState(true);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [invalidSections, setInvalidSections] = useState([]);
  const [currentSection, setCurrentSection] = useState('account');
  const sectionRefs = useRef({});

  useEffect(() => {
    const savedDraftRaw = localStorage.getItem(DRAFT_KEY);
    if (!savedDraftRaw) return;
    try {
      const parsed = JSON.parse(savedDraftRaw);
      if (parsed?.form) {
        setForm((prev) => ({
          ...prev,
          ...parsed.form,
          password: '',
          confirmPassword: '',
        }));
        if (parsed.form.gymName === 'Independent trainer') {
          setForm((prev) => ({ ...prev, isIndependentTrainer: true }));
        }
        setSuccess('Draft loaded. Re-upload profile image and certificates before submitting.');
      }
    } catch (_err) {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const verified = params.get('verified');
    const verifyPending = params.get('verifyPending');
    const reset = params.get('reset');

    if (reset === '1') {
      setShowSignup(false);
      setSuccess('Password reset successful. You can sign in now.');
      setError('');
      return;
    }

    if (verified === '1') {
      setShowSignup(false);
      setSuccess('Your email has been verified. You can sign in now.');
      setError('');
      return;
    }

    if (verified === '0') {
      setShowSignup(false);
      setError('Verification link is invalid or expired. Please request a new one.');
      setSuccess('');
      return;
    }

    if (verifyPending === '1') {
      setShowSignup(false);
      setSuccess('Registration successful. Please check your email and verify your account before logging in.');
      setError('');
    }
  }, [location.search]);

  useEffect(() => {
    if (!profileImg) {
      setProfilePreview('');
      return undefined;
    }
    const preview = URL.createObjectURL(profileImg);
    setProfilePreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [profileImg]);

  useEffect(() => {
    if (!coverImg) {
      setCoverPreview('');
      return undefined;
    }
    const preview = URL.createObjectURL(coverImg);
    setCoverPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [coverImg]);

  useEffect(() => {
    if (!showSignup) return undefined;

    const onScroll = () => {
      const offset = 200;
      let active = sectionIds[0];
      sectionIds.forEach((sectionId) => {
        const element = sectionRefs.current[sectionId];
        if (!element) return;
        const top = element.getBoundingClientRect().top;
        if (top - offset <= 0) {
          active = sectionId;
        }
      });
      setCurrentSection(active);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [showSignup]);

  const clearFieldError = (fieldName) => {
    setFieldErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const handleInput = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      if (name === 'isIndependentTrainer') {
        if (checked) {
          return {
            ...prev,
            isIndependentTrainer: true,
            gymName: 'Independent trainer',
          };
        }
        return {
          ...prev,
          isIndependentTrainer: false,
          gymName: '',
        };
      }
      return { ...prev, [name]: type === 'checkbox' ? checked : value };
    });
    clearFieldError(name);
    if (name === 'isIndependentTrainer') clearFieldError('gymName');
    setError('');
  };

  const handleSpecialtyToggle = (spec) => {
    setForm((prev) => ({
      ...prev,
      specialties: prev.specialties.includes(spec)
        ? prev.specialties.filter((s) => s !== spec)
        : [...prev.specialties, spec],
    }));
    clearFieldError('specialties');
    setError('');
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (type === 'profile') {
      setProfileImg(file);
      clearFieldError('profileImg');
    } else if (type === 'cover') {
      setCoverImg(file);
    }
    setError('');
  };

  const handleCertificatesChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (!selectedFiles.length) return;

    const invalidFile = selectedFiles.find(
      (file) => !certificateExtRegex.test(file.name) && !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type),
    );
    if (invalidFile) {
      setFieldErrors((prev) => ({
        ...prev,
        certificates: 'Only PDF, JPG, JPEG, and PNG files are accepted.',
      }));
      return;
    }

    setCertificates((prev) => {
      const merged = [...prev];
      selectedFiles.forEach((file) => {
        const exists = merged.some((item) => item.name === file.name && item.size === file.size);
        if (!exists) merged.push(file);
      });
      return merged;
    });
    clearFieldError('certificates');
    setError('');
  };

  const removeCertificateAt = (index) => {
    setCertificates((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const switchMode = (isSignup) => {
    setShowSignup(isSignup);
    setError('');
    setSuccess('');
    setFieldErrors({});
    setInvalidSections([]);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', {
        email: form.email,
        password: form.password,
        role: 'trainer',
      });
      localStorage.setItem('token', res.data.token);
      setSuccess('Login successful.');
      setTimeout(() => navigate('/trainer-dashboard'), 1000);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Login failed.'));
    } finally {
      setLoading(false);
    }
  };

  const scrollToSection = (sectionId) => {
    const element = sectionRefs.current[sectionId];
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setCurrentSection(sectionId);
  };

  const validateSignup = () => {
    const nextFieldErrors = {};
    const nextInvalidSections = [];

    const addError = (field, message, sectionId) => {
      if (!nextFieldErrors[field]) nextFieldErrors[field] = message;
      if (!nextInvalidSections.includes(sectionId)) nextInvalidSections.push(sectionId);
    };

    if (!form.firstName.trim()) addError('firstName', 'First name is required.', 'account');
    if (!form.lastName.trim()) addError('lastName', 'Last name is required.', 'account');
    if (!form.email.trim()) addError('email', 'Email address is required.', 'account');
    else if (!emailRegex.test(form.email.trim())) addError('email', 'Enter a valid email address.', 'account');

    if (!form.password) addError('password', 'Password is required.', 'account');
    else if (!strongPasswordRegex.test(form.password)) {
      addError('password', 'Use at least 8 characters with a number and a special character.', 'account');
    }
    if (!form.confirmPassword) addError('confirmPassword', 'Confirm password is required.', 'account');
    else if (form.confirmPassword !== form.password) addError('confirmPassword', 'Passwords do not match.', 'account');

    if (form.phone.trim() && !form.phoneCode) addError('phoneCode', 'Select a phone code or clear phone number.', 'account');
    if (form.phoneCode && !form.phone.trim()) addError('phone', 'Enter a phone number or clear phone code.', 'account');

    if (!form.displayName.trim()) addError('displayName', 'Trainer display name is required.', 'profile');
    if (!form.gymName.trim()) addError('gymName', 'Studio or gym name is required.', 'profile');
    if (!profileImg) addError('profileImg', 'Profile image is required.', 'profile');
    if (!form.bio.trim()) addError('bio', 'About section is required.', 'profile');
    else if (form.bio.trim().length < MIN_ABOUT_LENGTH) {
      addError('bio', `About must be at least ${MIN_ABOUT_LENGTH} characters.`, 'profile');
    }

    if (!form.currency) addError('currency', 'Currency is required.', 'services');
    if (!String(form.minCharge).trim()) addError('minCharge', 'Minimum charge is required.', 'services');
    else if (!Number.isFinite(Number(form.minCharge)) || Number(form.minCharge) <= 0) {
      addError('minCharge', 'Minimum charge must be a positive number.', 'services');
    }
    if (!form.specialties.length) addError('specialties', 'Select at least one service category.', 'services');

    if (!form.country) addError('country', 'Country is required.', 'location');
    if (!form.city.trim()) addError('city', 'City is required.', 'location');
    if (!form.area.trim()) addError('area', 'Area is required.', 'location');

    if (!certificates.length) {
      addError('certificates', 'Upload at least one valid trainer certification.', 'credentials');
    }

    if (certificates.length) {
      const invalidCert = certificates.find(
        (file) => !certificateExtRegex.test(file.name) && !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type),
      );
      if (invalidCert) addError('certificates', 'Only PDF, JPG, JPEG, and PNG files are accepted.', 'credentials');
    }

    if (!form.agreePrivacy) addError('agreePrivacy', 'You must agree to the Privacy Policy.', 'credentials');
    if (!form.agreeTerms) addError('agreeTerms', 'You must agree to the Terms and Conditions.', 'credentials');

    const firstInvalidSection = sectionIds.find((id) => nextInvalidSections.includes(id));
    return { nextFieldErrors, nextInvalidSections, firstInvalidSection };
  };

  const resetFormStateAfterSuccess = () => {
    setForm(defaultForm);
    setCertificates([]);
    setProfileImg(null);
    setCoverImg(null);
    setShowAllSpecialties(false);
    setFieldErrors({});
    setInvalidSections([]);
    localStorage.removeItem(DRAFT_KEY);
  };

  const handleSaveDraft = () => {
    const draftToSave = {
      form: {
        ...form,
        password: '',
        confirmPassword: '',
      },
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draftToSave));
    setSuccess('Draft saved locally. Password fields are not stored.');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const { nextFieldErrors, nextInvalidSections, firstInvalidSection } = validateSignup();
    setFieldErrors(nextFieldErrors);
    setInvalidSections(nextInvalidSections);

    if (firstInvalidSection) {
      setError('Please fix the highlighted fields before creating your account.');
      scrollToSection(firstInvalidSection);
      return;
    }

    setLoading(true);
    try {
      const name = `${form.firstName.trim()} ${form.lastName.trim()}`;
      const phoneValue = form.phone.trim() ? `${form.phoneCode || ''} ${form.phone.trim()}`.trim() : '';
      const minCharge = Number(form.minCharge);
      const profilePicture = profileImg ? await fileToDataUrl(profileImg) : '';

      const userRes = await axios.post('http://localhost:5000/api/auth/register', {
        name,
        email: form.email.trim(),
        password: form.password,
        role: 'trainer',
        location: form.city.trim(),
        phone: phoneValue,
        profilePicture,
      });

      localStorage.setItem('token', userRes.data.token);
      const token = userRes.data.token;
      const mapAddress = [form.building, form.street, form.area, form.city, form.country]
        .map((item) => String(item || '').trim())
        .filter(Boolean)
        .join(', ');

      await axios.post(
        'http://localhost:5000/api/trainers',
        {
          bio: form.bio.trim(),
          specialties: form.specialties,
          experience: 0,
          pricePerSession: minCharge,
          portfolio: [],
          certificates: certificates.map((file) => file.name),
          profilePicture,
          mapLocation: {
            address: mapAddress,
            city: form.city.trim(),
            country: form.country || 'Lebanon',
          },
        },
        { headers: { 'x-auth-token': token } },
      );

      localStorage.removeItem('token');
      setSuccess('Registration successful. Please verify your email before signing in.');
      resetFormStateAfterSuccess();
      setShowSuccessDialog(true);
      setTimeout(() => {
        navigate('/trainer-portal-register');
      }, 3500);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const modeButtonSx = (active) => ({
    justifyContent: 'center',
    borderRadius: 1.5,
    py: 1.1,
    fontWeight: 800,
    color: active ? '#fff' : '#17212b',
    bgcolor: active ? '#e53935' : '#fff',
    border: active ? '1px solid #e53935' : '1px solid #dce3ea',
    '&:hover': {
      bgcolor: active ? '#c62828' : '#f6f8fa',
      borderColor: active ? '#c62828' : '#c9d3dc',
    },
  });

  const completionChecks = buildCompletionChecks(form, profileImg, certificates);
  const completionPercent = Math.round((completionChecks.filter(Boolean).length / completionChecks.length) * 100);

  const benefits = [
    { icon: <CalendarMonthOutlinedIcon />, text: 'Publish classes' },
    { icon: <EventAvailableOutlinedIcon />, text: 'Receive bookings' },
    { icon: <TrendingUpOutlinedIcon />, text: 'Track growth' },
  ];

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f4f6f8', py: { xs: 2.5, md: 5 }, px: { xs: 1.5, md: 2 } }}>
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2, mb: 2.5 }}>
          <Stack direction="row" spacing={1.2} alignItems="center">
            <Box sx={{ width: 42, height: 42, borderRadius: 1.5, bgcolor: '#e53935', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FitnessCenterIcon />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 900, color: '#17212b', fontSize: '1.2rem' }}>LetsTrain</Typography>
              <Typography variant="body2" sx={{ color: '#6d7882' }}>Trainer portal</Typography>
            </Box>
          </Stack>
          <Button
            variant="outlined"
            startIcon={<HomeOutlinedIcon />}
            onClick={() => navigate('/')}
            sx={{
              minHeight: 46,
              px: { xs: 1.7, sm: 2.4 },
              borderRadius: 1.5,
              borderColor: '#ffc4c4',
              bgcolor: '#fff',
              color: '#c62828',
              fontWeight: 900,
              textTransform: 'none',
              boxShadow: '0 10px 24px rgba(23, 33, 43, 0.08)',
              '& .MuiButton-startIcon': {
                mr: 0.8,
                color: '#e53935',
              },
              '&:hover': {
                bgcolor: '#fff5f5',
                borderColor: '#e53935',
                color: '#b71c1c',
                boxShadow: '0 14px 28px rgba(229, 57, 53, 0.16)',
                transform: 'translateY(-1px)',
              },
            }}
          >
            Back to home
          </Button>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '320px minmax(0, 1fr)', lg: '340px minmax(0, 1fr)' },
            gap: 3,
            alignItems: 'flex-start',
          }}
        >
          <Box>
            <Paper
              elevation={0}
              sx={{
                borderRadius: 2,
                p: { xs: 2.5, md: 3 },
                bgcolor: '#17212b',
                color: '#fff',
                border: '1px solid #263442',
                position: { md: 'sticky' },
                top: { md: 24 },
              }}
            >
              <Stack spacing={2.5}>
                <Box>
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 1.3, py: 0.7, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.08)', color: '#ffb4ad', mb: 2 }}>
                    <BadgeOutlinedIcon sx={{ fontSize: 20 }} />
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>For trainers</Typography>
                  </Box>
                  <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1.05, mb: 1.5 }}>
                    Build your public trainer profile.
                  </Typography>
                  <Typography sx={{ color: '#c5ced6', lineHeight: 1.7 }}>
                    Set up your account, services, location, and credentials in one clean flow.
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1}>
                  <Button fullWidth onClick={() => switchMode(true)} sx={modeButtonSx(showSignup)}>
                    Sign up
                  </Button>
                  <Button fullWidth onClick={() => switchMode(false)} sx={modeButtonSx(!showSignup)}>
                    Sign in
                  </Button>
                </Stack>

                <Divider sx={{ borderColor: 'rgba(255,255,255,0.14)' }} />

                <Stack spacing={1.2}>
                  {benefits.map((item) => (
                    <Stack key={item.text} direction="row" spacing={1.3} alignItems="center" sx={{ color: '#e8edf2' }}>
                      <Box sx={{ width: 36, height: 36, borderRadius: 1.3, bgcolor: 'rgba(255,255,255,0.08)', color: '#ffb4ad', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {item.icon}
                      </Box>
                      <Typography sx={{ fontWeight: 700 }}>{item.text}</Typography>
                    </Stack>
                  ))}
                </Stack>

                {showSignup && (
                  <Box sx={{ pt: 1 }}>
                    <Stack spacing={0.8} sx={{ mb: 1.6 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" sx={{ color: '#d6dde4', fontWeight: 700 }}>
                          Form completion
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#ffb4ad', fontWeight: 900 }}>
                          {completionPercent}%
                        </Typography>
                      </Stack>
                      <Box sx={{ width: '100%', height: 8, borderRadius: 99, bgcolor: 'rgba(255,255,255,0.15)' }}>
                        <Box
                          sx={{
                            width: `${completionPercent}%`,
                            height: '100%',
                            borderRadius: 99,
                            bgcolor: '#e53935',
                            transition: 'width 0.25s ease',
                          }}
                        />
                      </Box>
                    </Stack>

                    {sidebarSteps.map((step, index) => {
                      const isActive = currentSection === step.id;
                      const hasError = invalidSections.includes(step.id);
                      return (
                        <Stack key={step.id} direction="row" spacing={1.2} alignItems="center" sx={{ mb: index === sidebarSteps.length - 1 ? 0 : 1.1 }}>
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              bgcolor: isActive || hasError ? '#e53935' : 'rgba(255,255,255,0.1)',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 12,
                              fontWeight: 900,
                              flexShrink: 0,
                            }}
                          >
                            {index + 1}
                          </Box>
                          <Button
                            type="button"
                            onClick={() => scrollToSection(step.id)}
                            sx={{
                              p: 0,
                              minWidth: 0,
                              textTransform: 'none',
                              justifyContent: 'flex-start',
                              color: hasError ? '#ffcdd2' : '#d6dde4',
                              fontWeight: isActive ? 900 : 700,
                            }}
                          >
                            {step.label}
                          </Button>
                        </Stack>
                      );
                    })}
                  </Box>
                )}
              </Stack>
            </Paper>
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Paper
              elevation={0}
              sx={{
                borderRadius: 2,
                bgcolor: '#fff',
                border: '1px solid #dde5ec',
                boxShadow: '0 18px 45px rgba(23, 33, 43, 0.08)',
                overflow: 'hidden',
              }}
            >
              {showSignup ? (
                <Box component="form" onSubmit={handleSubmit} noValidate>
                  <Box sx={{ p: { xs: 2.5, md: 3.5 }, pb: { xs: 2.5, md: 3 } }}>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: '#17212b', mb: 1 }}>
                      Create trainer account
                    </Typography>
                  </Box>

                  <Box sx={{ px: { xs: 2.5, md: 3.5 } }}>
                    {error && <Alert severity="error" sx={{ mb: 2.5 }}>{error}</Alert>}
                    {success && <Alert severity="success" sx={{ mb: 2.5 }}>{success}</Alert>}

                    <Box
                      sx={{ ...sectionSx, borderTop: 'none', pt: 0 }}
                      ref={(element) => { sectionRefs.current.account = element; }}
                    >
                      <SectionHeader number="1" title="Account details" />
                      <FormGrid>
                        <FieldCell md={6}>
                          <TextField
                            label="First name"
                            name="firstName"
                            value={form.firstName}
                            onChange={handleInput}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.firstName)}
                            helperText={fieldErrors.firstName || ' '}
                          />
                        </FieldCell>
                        <FieldCell md={6}>
                          <TextField
                            label="Last name"
                            name="lastName"
                            value={form.lastName}
                            onChange={handleInput}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.lastName)}
                            helperText={fieldErrors.lastName || ' '}
                          />
                        </FieldCell>
                        <FieldCell md={6}>
                          <TextField
                            label="Email address"
                            name="email"
                            value={form.email}
                            onChange={handleInput}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.email)}
                            helperText={fieldErrors.email || ' '}
                          />
                          <FormControlLabel control={<Checkbox checked={form.hideEmail} onChange={handleInput} name="hideEmail" />} label="Hide email on profile" sx={compactCheckSx} />
                        </FieldCell>
                        <FieldCell md={3}>
                          <FormControl fullWidth sx={fieldSx} error={Boolean(fieldErrors.phoneCode)}>
                            <InputLabel>Phone code</InputLabel>
                            <Select name="phoneCode" value={form.phoneCode} onChange={handleInput} label="Phone code">
                              {phoneCodes.map((code) => (
                                <MenuItem key={code} value={code}>{code}</MenuItem>
                              ))}
                            </Select>
                            <FormHelperText>{fieldErrors.phoneCode || ' '}</FormHelperText>
                          </FormControl>
                        </FieldCell>
                        <FieldCell md={3}>
                          <TextField
                            label="Phone number"
                            name="phone"
                            value={form.phone}
                            onChange={handleInput}
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.phone)}
                            helperText={fieldErrors.phone || 'Optional'}
                          />
                          <FormControlLabel control={<Checkbox checked={form.hidePhone} onChange={handleInput} name="hidePhone" />} label="Hide phone" sx={compactCheckSx} />
                        </FieldCell>
                        <FieldCell md={6}>
                          <TextField
                            label="Password"
                            name="password"
                            value={form.password}
                            onChange={handleInput}
                            type={showSignupPassword ? 'text' : 'password'}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.password)}
                            helperText={fieldErrors.password || 'Use at least 8 characters with a number and a special character.'}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  <IconButton onClick={() => setShowSignupPassword((prev) => !prev)} edge="end" aria-label={showSignupPassword ? 'Hide password' : 'Show password'}>
                                    {showSignupPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                                  </IconButton>
                                </InputAdornment>
                              ),
                            }}
                          />
                        </FieldCell>
                        <FieldCell md={6}>
                          <TextField
                            label="Confirm password"
                            name="confirmPassword"
                            value={form.confirmPassword}
                            onChange={handleInput}
                            type={showSignupConfirmPassword ? 'text' : 'password'}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.confirmPassword)}
                            helperText={fieldErrors.confirmPassword || ' '}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  <IconButton onClick={() => setShowSignupConfirmPassword((prev) => !prev)} edge="end" aria-label={showSignupConfirmPassword ? 'Hide password' : 'Show password'}>
                                    {showSignupConfirmPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                                  </IconButton>
                                </InputAdornment>
                              ),
                            }}
                          />
                        </FieldCell>
                      </FormGrid>
                    </Box>

                    <Box
                      sx={sectionSx}
                      ref={(element) => { sectionRefs.current.profile = element; }}
                    >
                      <SectionHeader number="2" title="Profile" />
                      <FormGrid>
                        <FieldCell md={6}>
                          <TextField
                            label="Trainer display name"
                            name="displayName"
                            value={form.displayName}
                            onChange={handleInput}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.displayName)}
                            helperText={fieldErrors.displayName || ' '}
                          />
                        </FieldCell>
                        <FieldCell md={6}>
                          <TextField
                            label="Studio or gym name"
                            name="gymName"
                            value={form.gymName}
                            onChange={handleInput}
                            required
                            fullWidth
                            disabled={form.isIndependentTrainer}
                            sx={fieldSx}
                            error={Boolean(fieldErrors.gymName)}
                            helperText={fieldErrors.gymName || ' '}
                          />
                          <FormControlLabel
                            control={<Checkbox checked={form.isIndependentTrainer} onChange={handleInput} name="isIndependentTrainer" />}
                            label="Independent trainer"
                            sx={compactCheckSx}
                          />
                        </FieldCell>
                        <FieldCell md={6}>
                          <UploadPanel
                            id="profile-img-input"
                            title="Profile image"
                            detail="Recommended: square image, 800x800px"
                            accept="image/*"
                            onChange={(e) => handleFileChange(e, 'profile')}
                            error={fieldErrors.profileImg}
                            required
                            describedBy="profile-img-error"
                          />
                          {profilePreview && (
                            <Stack spacing={1} sx={{ mt: 1.2 }}>
                              <Box component="img" src={profilePreview} alt="Profile preview" sx={{ width: 110, height: 110, borderRadius: 1.5, objectFit: 'cover', border: '1px solid #dce4ec' }} />
                              <Button
                                type="button"
                                onClick={() => setProfileImg(null)}
                                variant="outlined"
                                size="small"
                                startIcon={<DeleteOutlineIcon />}
                                sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 700 }}
                              >
                                Remove image
                              </Button>
                            </Stack>
                          )}
                        </FieldCell>
                        <FieldCell md={6}>
                          <UploadPanel
                            id="cover-img-input"
                            title="Cover image"
                            detail="Recommended: wide image, 1600x600px"
                            accept="image/*"
                            onChange={(e) => handleFileChange(e, 'cover')}
                            describedBy="cover-img-help"
                          />
                          {coverPreview && (
                            <Stack spacing={1} sx={{ mt: 1.2 }}>
                              <Box component="img" src={coverPreview} alt="Cover preview" sx={{ width: '100%', maxWidth: 270, height: 96, borderRadius: 1.2, objectFit: 'cover', border: '1px solid #dce4ec' }} />
                              <Button
                                type="button"
                                onClick={() => setCoverImg(null)}
                                variant="outlined"
                                size="small"
                                startIcon={<DeleteOutlineIcon />}
                                sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 700 }}
                              >
                                Remove image
                              </Button>
                            </Stack>
                          )}
                        </FieldCell>
                        <FieldCell sm={2} md={12}>
                          <TextField
                            label="About"
                            name="bio"
                            value={form.bio}
                            onChange={handleInput}
                            fullWidth
                            required
                            multiline
                            minRows={5}
                            placeholder="Tell trainees about your experience, training style, specialties, and the type of clients you help."
                            error={Boolean(fieldErrors.bio)}
                            helperText={fieldErrors.bio || `${form.bio.trim().length}/${MIN_ABOUT_LENGTH}+ characters`}
                            sx={{
                              ...fieldSx,
                              '& .MuiOutlinedInput-root': {
                                ...fieldSx['& .MuiOutlinedInput-root'],
                                alignItems: 'flex-start',
                              },
                            }}
                          />
                        </FieldCell>
                      </FormGrid>
                    </Box>

                    <Box
                      sx={sectionSx}
                      ref={(element) => { sectionRefs.current.services = element; }}
                    >
                      <SectionHeader number="3" title="Services and pricing" />
                      <FormGrid>
                        <FieldCell md={4}>
                          <FormControl fullWidth required sx={fieldSx} error={Boolean(fieldErrors.currency)}>
                            <InputLabel>Currency</InputLabel>
                            <Select name="currency" value={form.currency} onChange={handleInput} label="Currency">
                              {currencies.map((cur) => (
                                <MenuItem key={cur} value={cur}>{cur}</MenuItem>
                              ))}
                            </Select>
                            <FormHelperText>{fieldErrors.currency || ' '}</FormHelperText>
                          </FormControl>
                        </FieldCell>
                        <FieldCell md={8}>
                          <TextField
                            label="Minimum charge per session"
                            name="minCharge"
                            value={form.minCharge}
                            onChange={handleInput}
                            required
                            fullWidth
                            type="number"
                            sx={fieldSx}
                            error={Boolean(fieldErrors.minCharge)}
                            helperText={fieldErrors.minCharge || ' '}
                          />
                        </FieldCell>
                        <FieldCluster>
                          <PanelHeading
                            title="Service categories *"
                            detail="Select at least one category."
                            action={<SelectedCount count={form.specialties.length} />}
                          />
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                            {(showAllSpecialties ? specialtiesList : specialtiesList.slice(0, 10)).map((spec) => {
                              const selected = form.specialties.includes(spec);
                              return (
                                <SpecialtyChip
                                  key={spec}
                                  label={spec}
                                  selected={selected}
                                  onClick={() => handleSpecialtyToggle(spec)}
                                />
                              );
                            })}
                          </Stack>
                          {fieldErrors.specialties && (
                            <Typography sx={{ mt: 1, color: '#d32f2f', fontSize: '0.78rem', fontWeight: 700 }}>
                              {fieldErrors.specialties}
                            </Typography>
                          )}
                          <Button
                            onClick={() => setShowAllSpecialties((prev) => !prev)}
                            endIcon={showAllSpecialties ? <KeyboardArrowUpOutlinedIcon /> : <KeyboardArrowDownOutlinedIcon />}
                            sx={{ color: '#e53935', fontWeight: 900, textTransform: 'none', mt: 1.4, px: 0 }}
                          >
                            {showAllSpecialties ? 'Show fewer services' : 'Show more services'}
                          </Button>
                        </FieldCluster>
                      </FormGrid>
                    </Box>

                    <Box
                      sx={sectionSx}
                      ref={(element) => { sectionRefs.current.location = element; }}
                    >
                      <SectionHeader number="4" title="Location" subtitle="Exact address details are optional and can stay hidden from your public profile." />
                      <FormGrid>
                        <FieldCell md={4}>
                          <FormControl fullWidth required sx={fieldSx} error={Boolean(fieldErrors.country)}>
                            <InputLabel>Country</InputLabel>
                            <Select name="country" value={form.country} onChange={handleInput} label="Country">
                              {countries.map((country) => (
                                <MenuItem key={country} value={country}>{country}</MenuItem>
                              ))}
                            </Select>
                            <FormHelperText>{fieldErrors.country || ' '}</FormHelperText>
                          </FormControl>
                        </FieldCell>
                        <FieldCell md={4}>
                          <TextField
                            label="City"
                            name="city"
                            value={form.city}
                            onChange={handleInput}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.city)}
                            helperText={fieldErrors.city || ' '}
                          />
                        </FieldCell>
                        <FieldCell md={4}>
                          <TextField
                            label="Area"
                            name="area"
                            value={form.area}
                            onChange={handleInput}
                            required
                            fullWidth
                            sx={fieldSx}
                            error={Boolean(fieldErrors.area)}
                            helperText={fieldErrors.area || ' '}
                          />
                        </FieldCell>
                        <FieldCell md={5}>
                          <TextField label="Street (optional)" name="street" value={form.street} onChange={handleInput} fullWidth sx={fieldSx} />
                        </FieldCell>
                        <FieldCell md={5}>
                          <TextField label="Building (optional)" name="building" value={form.building} onChange={handleInput} fullWidth sx={fieldSx} />
                        </FieldCell>
                        <FieldCell md={2}>
                          <TextField label="Floor (optional)" name="floor" value={form.floor} onChange={handleInput} fullWidth sx={fieldSx} />
                        </FieldCell>
                      </FormGrid>
                    </Box>

                    <Box
                      sx={sectionSx}
                      ref={(element) => { sectionRefs.current.credentials = element; }}
                    >
                      <SectionHeader number="5" title="Links and credentials" />
                      <FormGrid>
                        <FieldCell md={4}>
                          <TextField
                            label="Website"
                            name="website"
                            value={form.website}
                            onChange={handleInput}
                            fullWidth
                            sx={fieldSx}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <PublicOutlinedIcon sx={{ color: '#e53935' }} />
                                </InputAdornment>
                              ),
                            }}
                          />
                        </FieldCell>
                        <FieldCell md={4}>
                          <TextField
                            label="Facebook"
                            name="facebook"
                            value={form.facebook}
                            onChange={handleInput}
                            fullWidth
                            sx={fieldSx}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <FacebookOutlinedIcon sx={{ color: '#e53935' }} />
                                </InputAdornment>
                              ),
                            }}
                          />
                        </FieldCell>
                        <FieldCell md={4}>
                          <TextField
                            label="Instagram"
                            name="instagram"
                            value={form.instagram}
                            onChange={handleInput}
                            fullWidth
                            sx={fieldSx}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <InstagramIcon sx={{ color: '#e53935' }} />
                                </InputAdornment>
                              ),
                            }}
                          />
                        </FieldCell>
                        <FieldCell sm={2} md={12}>
                          <UploadPanel
                            id="certificates-input"
                            title="Certificates"
                            detail="Upload at least one valid trainer certification. PDF, JPG, or PNG accepted."
                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                            multiple
                            onChange={handleCertificatesChange}
                            error={fieldErrors.certificates}
                            required
                            describedBy="certificates-error"
                          />
                          {certificates.length > 0 && (
                            <Stack direction="row" spacing={1} sx={{ mt: 1.2, flexWrap: 'wrap', rowGap: 1 }}>
                              {certificates.map((file, index) => (
                                <Chip
                                  key={`${file.name}-${index}`}
                                  label={file.name}
                                  onDelete={() => removeCertificateAt(index)}
                                  sx={{ maxWidth: '100%' }}
                                />
                              ))}
                            </Stack>
                          )}
                        </FieldCell>
                      </FormGrid>
                    </Box>
                  </Box>

                  <Box sx={{ px: { xs: 2.5, md: 3.5 }, py: 2.5, bgcolor: '#f8fafb', borderTop: '1px solid #e6ebf0' }}>
                    <Stack spacing={0.35}>
                      <FormControlLabel control={<Checkbox checked={form.agreePrivacy} onChange={handleInput} name="agreePrivacy" required />} label="I agree to the Privacy Policy" />
                      {fieldErrors.agreePrivacy && (
                        <Typography sx={{ color: '#d32f2f', ml: 1.2, fontSize: '0.76rem', fontWeight: 700 }}>
                          {fieldErrors.agreePrivacy}
                        </Typography>
                      )}

                      <FormControlLabel control={<Checkbox checked={form.agreeTerms} onChange={handleInput} name="agreeTerms" required />} label="I agree to the Terms and Conditions" />
                      {fieldErrors.agreeTerms && (
                        <Typography sx={{ color: '#d32f2f', ml: 1.2, fontSize: '0.76rem', fontWeight: 700 }}>
                          {fieldErrors.agreeTerms}
                        </Typography>
                      )}
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" sx={{ mt: 2 }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                        <Button onClick={() => switchMode(false)} sx={{ color: '#45525f', fontWeight: 800, textTransform: 'none' }}>
                          Already have an account?
                        </Button>
                        <Button
                          type="button"
                          onClick={handleSaveDraft}
                          variant="outlined"
                          sx={{ borderColor: '#d0dae3', color: '#344350', fontWeight: 800, textTransform: 'none' }}
                        >
                          Save draft
                        </Button>
                      </Stack>
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={loading}
                        sx={{
                          minHeight: 52,
                          px: 4,
                          borderRadius: 1.5,
                          bgcolor: '#e53935',
                          fontWeight: 900,
                          boxShadow: '0 12px 24px rgba(229, 57, 53, 0.22)',
                          '&:hover': { bgcolor: '#c62828' },
                        }}
                      >
                        {loading ? 'Creating account...' : 'Create account'}
                      </Button>
                    </Stack>
                  </Box>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleLogin} sx={{ p: { xs: 2.5, md: 3.5 } }}>
                  <Typography variant="h4" sx={{ fontWeight: 900, color: '#17212b', mb: 1 }}>
                    Sign in to your account
                  </Typography>
                  <Typography sx={{ color: '#6d7882', mb: 3 }}>
                    Continue to your trainer dashboard.
                  </Typography>

                  {error && <Alert severity="error" sx={{ mb: 2.5 }}>{error}</Alert>}
                  {success && <Alert severity="success" sx={{ mb: 2.5 }}>{success}</Alert>}

                  <Stack spacing={2}>
                    <TextField
                      label="Email address"
                      name="email"
                      value={form.email}
                      onChange={handleInput}
                      required
                      fullWidth
                      sx={fieldSx}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailOutlinedIcon sx={{ color: '#e53935' }} />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      label="Password"
                      name="password"
                      value={form.password}
                      onChange={handleInput}
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      fullWidth
                      sx={fieldSx}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockOutlinedIcon sx={{ color: '#e53935' }} />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowLoginPassword((prev) => !prev)} edge="end" aria-label={showLoginPassword ? 'Hide password' : 'Show password'}>
                              {showLoginPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <Button
                      type="button"
                      component={Link}
                      to="/forgot-password?role=trainer"
                      sx={{
                        alignSelf: 'flex-end',
                        mt: -0.8,
                        mb: 0.2,
                        color: '#d32f2f',
                        fontWeight: 700,
                        textTransform: 'none',
                        minWidth: 'auto',
                        p: 0,
                      }}
                    >
                      Forgot password?
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={loading}
                      sx={{
                        minHeight: 54,
                        borderRadius: 1.5,
                        bgcolor: '#e53935',
                        fontWeight: 900,
                        boxShadow: '0 12px 24px rgba(229, 57, 53, 0.22)',
                        '&:hover': { bgcolor: '#c62828' },
                      }}
                    >
                      {loading ? 'Signing in...' : 'Sign in'}
                    </Button>
                    <Button onClick={() => switchMode(true)} sx={{ color: '#e53935', fontWeight: 900, textTransform: 'none' }}>
                      Create a trainer account
                    </Button>
                  </Stack>
                </Box>
              )}
            </Paper>
          </Box>
        </Box>
      </Container>

      <Dialog open={showSuccessDialog} onClose={() => setShowSuccessDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ textAlign: 'center', pt: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
            <CheckCircleOutlineIcon sx={{ fontSize: 60, color: '#4caf50' }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 900, color: '#15202b' }}>
            Registration Successful!
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', py: 2 }}>
          <Typography sx={{ color: '#5f6f7e', lineHeight: 1.6 }}>
            Thank you for signing up! Please verify your email first, then wait for admin approval. You will be notified once your profile has been approved and you can start accepting clients.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button
            onClick={() => {
              setShowSuccessDialog(false);
              navigate('/trainer-portal-register');
            }}
            variant="contained"
            sx={{
              bgcolor: '#e53935',
              color: '#fff',
              fontWeight: 900,
              px: 3,
              '&:hover': { bgcolor: '#c62828' },
            }}
          >
            Go to Trainer Portal
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TrainerPortalRegister;
