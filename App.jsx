import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { decode } from 'base64-arraybuffer';
import { getSupabaseClient } from './supabase';

const yearsOfStudy = ['Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'];
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PREFERENCES_KEY = 'visualr.student.preferences.v1';
const PHOTO_BUCKET = 'student-id-photos';
const dayKeys = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const week = {
  Mon: [
    { time: '08:00', end: '08:45', subject: 'Mathematics', teacher: 'Ms. Owusu', room: 'Room 204' },
    { time: '09:00', end: '09:45', subject: 'English', teacher: 'Mr. Adjei', room: 'Room 112' },
    { time: '10:30', end: '11:15', subject: 'Biology', teacher: 'Dr. Mensah', room: 'Lab 2' },
    { time: '12:00', end: '12:45', subject: 'History', teacher: 'Mrs. Boateng', room: 'Room 118' },
  ],
  Tue: [
    { time: '08:00', end: '08:45', subject: 'Computer Science', teacher: 'Mr. Tetteh', room: 'ICT Lab' },
    { time: '09:00', end: '09:45', subject: 'Mathematics', teacher: 'Ms. Owusu', room: 'Room 204' },
    { time: '10:30', end: '11:15', subject: 'Art & Design', teacher: 'Ms. Arthur', room: 'Studio 1' },
    { time: '12:00', end: '12:45', subject: 'Physics', teacher: 'Mr. Danso', room: 'Lab 1' },
  ],
  Wed: [
    { time: '08:00', end: '08:45', subject: 'English', teacher: 'Mr. Adjei', room: 'Room 112' },
    { time: '09:00', end: '09:45', subject: 'Biology', teacher: 'Dr. Mensah', room: 'Lab 2' },
    { time: '10:30', end: '11:15', subject: 'Mathematics', teacher: 'Ms. Owusu', room: 'Room 204' },
    { time: '12:00', end: '12:45', subject: 'Music', teacher: 'Mr. Kusi', room: 'Hall B' },
  ],
  Thu: [
    { time: '08:00', end: '08:45', subject: 'Physics', teacher: 'Mr. Danso', room: 'Lab 1' },
    { time: '09:00', end: '09:45', subject: 'History', teacher: 'Mrs. Boateng', room: 'Room 118' },
    { time: '10:30', end: '11:15', subject: 'Computer Science', teacher: 'Mr. Tetteh', room: 'ICT Lab' },
    { time: '12:00', end: '12:45', subject: 'English', teacher: 'Mr. Adjei', room: 'Room 112' },
  ],
  Fri: [
    { time: '08:00', end: '08:45', subject: 'Mathematics', teacher: 'Ms. Owusu', room: 'Room 204' },
    { time: '09:00', end: '09:45', subject: 'Art & Design', teacher: 'Ms. Arthur', room: 'Studio 1' },
    { time: '10:30', end: '11:15', subject: 'Biology', teacher: 'Dr. Mensah', room: 'Lab 2' },
    { time: '12:00', end: '12:45', subject: 'Assembly', teacher: 'School office', room: 'Main hall' },
  ],
};

const updates = [
  {
    id: 'u1',
    kind: 'Class',
    title: 'Biology moved to Lab 2',
    body: 'Today’s 10:30 Biology lesson meets in Lab 2 while Room 118 is being repainted.',
    when: 'Today · 07:40',
  },
  {
    id: 'u2',
    kind: 'School',
    title: 'Science fair entries close Friday',
    body: 'Submit your project title to Ms. Owusu by 15:00 on Friday to take part in this term’s science fair.',
    when: 'Today · 06:15',
  },
  {
    id: 'u3',
    kind: 'Reminder',
    title: 'Mid-term timetable published',
    body: 'The mid-term timetable is now in your Timetable tab. Check your exam rooms this week.',
    when: 'Yesterday · 16:20',
  },
  {
    id: 'u4',
    kind: 'School',
    title: 'Library open until 18:00',
    body: 'The library has extended opening hours during revision week. Bring your student ID to borrow books.',
    when: 'Mon · 09:00',
  },
];

const subjectTones = {
  Mathematics: 'lilac',
  English: 'blue',
  Biology: 'green',
  History: 'peach',
  'Computer Science': 'lilac',
  'Art & Design': 'peach',
  Physics: 'blue',
  Music: 'green',
  Assembly: 'grey',
};

const shortSubjects = {
  Mathematics: 'Math',
  'Computer Science': 'Computing',
  'Art & Design': 'Art',
};

const GRID_START = 8 * 60;
const GRID_END = 13 * 60;
const hourMarks = [8, 9, 10, 11, 12, 13];

const toneColors = {
  lilac: { bg: '#e0dbfb', text: '#4f3fb8' },
  blue: { bg: '#dcecfb', text: '#2f6ba8' },
  green: { bg: '#d7f5e0', text: '#2c7c46' },
  peach: { bg: '#fbe3d4', text: '#9d5226' },
  grey: { bg: '#ebe8f1', text: '#6b6377' },
};

const C = {
  bg: '#f3f2f7',
  card: '#ffffff',
  ink: '#14121a',
  muted: '#86828f',
  line: '#ebe8f1',
  purple: '#8d7cf2',
  purpleDeep: '#6f5bd9',
  purpleSoft: '#e0dbfb',
  green: '#c9f7d2',
  nav: '#14121a',
  danger: '#c04141',
};

function randomCode(length) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
}

function mapApplication(row, photo = '') {
  if (!row) return null;
  return {
    id: row.id,
    applicationNo: `IDA-${row.id.slice(0, 8).toUpperCase()}`,
    name: row.full_name,
    yearOfStudy: row.year_of_study,
    photo,
    status: row.status,
    corrections: row.corrections || '',
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    studentNo: row.student_number,
    qrValue: row.qr_value || null,
  };
}

function minutesOf(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function isLessonNow(lesson, day) {
  const now = new Date();
  const todayKey = weekdayNames[now.getDay()];
  if (day !== todayKey) return false;
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= minutesOf(lesson.time) && minutes < minutesOf(lesson.end);
}

function lessonTone(subject) {
  return subjectTones[subject] || 'lilac';
}

function shortSubject(subject) {
  return shortSubjects[subject] || subject;
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value));
}

function getNextClass() {
  const now = new Date();
  for (let offset = 0; offset < 8; offset += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const key = weekdayNames[date.getDay()];
    const lessons = week[key];
    if (!lessons) continue;
    for (const lesson of lessons) {
      const [hours, minutes] = lesson.time.split(':').map(Number);
      const start = new Date(date);
      start.setHours(hours, minutes, 0, 0);
      if (start > now) {
        const minutesAway = Math.round((start - now) / 60000);
        return { ...lesson, day: key, isToday: offset === 0, minutesAway };
      }
    }
  }
  return null;
}

function Icon({ name, size = 18, color = C.ink }) {
  return <Ionicons name={name} size={size} color={color} />;
}

function RoundButton({ icon, onPress, label, light = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.roundButton, light && styles.roundButtonLight, pressed && styles.pressed]}
    >
      <Icon name={icon} size={18} color={light ? C.ink : C.ink} />
    </Pressable>
  );
}

function PrimaryButton({ label, onPress, disabled = false, ghost = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        ghost ? styles.ghostButton : styles.primaryButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={ghost ? styles.ghostButtonText : styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function Field({ label, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Avatar({ photo, name, onPress, size = 38 }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open my profile"
      onPress={onPress}
      style={({ pressed }) => [styles.avatar, { width: size, height: size, borderRadius: size / 2 }, pressed && styles.pressed]}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <Text style={styles.avatarText}>{initials(name)}</Text>
      )}
    </Pressable>
  );
}

function ScreenHeader({ eyebrow, title, onBack, children }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        {onBack ? (
          <RoundButton icon="chevron-back" label="Go back" onPress={onBack} />
        ) : (
          <View style={styles.headerSpacer} />
        )}
        {children}
      </View>
      <Text style={styles.headerEyebrow}>{eyebrow}</Text>
      <Text style={styles.headerTitle}>{title}</Text>
    </View>
  );
}

function LessonCard({ lesson, day, nowTime }) {
  const past = lesson.end <= nowTime;
  const current = isLessonNow(lesson, day);
  const tone = toneColors[lessonTone(lesson.subject)];
  return (
    <View style={[styles.lessonCard, past && styles.lessonCardPast, current && styles.lessonCardNow]}>
      <View style={styles.lessonTime}>
        <Icon name="time-outline" size={13} color={C.muted} />
        <Text style={styles.lessonTimeText}>{lesson.time}</Text>
        <View style={styles.lessonDash} />
        <Text style={styles.lessonTimeText}>{lesson.end}</Text>
      </View>
      <View style={styles.lessonBody}>
        <Text style={styles.lessonSubject}>{lesson.subject}</Text>
        <Text style={styles.lessonRoom}>{lesson.room}</Text>
        <View style={styles.lessonTeacherRow}>
          <View style={[styles.teacherAvatar, { backgroundColor: tone.bg }]}>
            <Text style={[styles.teacherAvatarText, { color: tone.text }]}>{initials(lesson.teacher)}</Text>
          </View>
          <Text style={styles.lessonTeacher}>{lesson.teacher}</Text>
        </View>
      </View>
      {current && (
        <View style={styles.nowTag}>
          <Text style={styles.nowTagText}>Now</Text>
        </View>
      )}
    </View>
  );
}

function UpdateCard({ update, unread = false, onPress, compact = false }) {
  const kindColor = toneColors[update.kind === 'Class' ? 'lilac' : update.kind === 'School' ? 'blue' : 'green'];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.updateCard, compact && styles.updateCardCompact, unread && styles.updateCardUnread, pressed && styles.pressed]}
    >
      <View style={styles.updateTop}>
        <View style={[styles.kindChip, { backgroundColor: kindColor.bg }]}>
          <Text style={[styles.kindChipText, { color: kindColor.text }]}>{update.kind}</Text>
        </View>
        <Text style={styles.updateWhen}>{update.when}</Text>
        {unread && <View style={styles.unreadDot} />}
      </View>
      <Text style={styles.updateTitle}>{update.title}</Text>
      {!compact && <Text style={styles.updateBody}>{update.body}</Text>}
    </Pressable>
  );
}

function TabBar({ screen, unreadCount, onNavigate }) {
  const tabs = [
    { key: 'home', icon: 'grid-outline', activeIcon: 'grid', label: 'Home' },
    { key: 'schedule', icon: 'calendar-outline', activeIcon: 'calendar', label: 'Timetable' },
    { key: 'updates', icon: 'newspaper-outline', activeIcon: 'newspaper', label: 'Updates', dot: unreadCount > 0 },
    { key: 'id', icon: 'person-outline', activeIcon: 'person', label: 'My profile' },
  ];
  return (
    <View style={styles.tabbar}>
      {tabs.map((tab) => {
        const active = tab.key === screen || (tab.key === 'id' && screen === 'apply');
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
            onPress={() => onNavigate(tab.key)}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <Icon name={active ? tab.activeIcon : tab.icon} size={22} color={active ? C.ink : '#8f8a9c'} />
            {tab.dot && <View style={styles.tabDot} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState(null);
  const [application, setApplication] = useState(null);
  const [remindersOn, setRemindersOn] = useState(true);
  const [readUpdates, setReadUpdates] = useState(['u3']);
  const [screen, setScreen] = useState('welcome');
  const [view, setView] = useState('week');
  const [welcomeScreen, setWelcomeScreen] = useState('welcome');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [applicationBusy, setApplicationBusy] = useState(false);

  const [applyName, setApplyName] = useState('');
  const [applyYear, setApplyYear] = useState(yearsOfStudy[0]);
  const [applyStudentNo, setApplyStudentNo] = useState('');
  const [applyPhoto, setApplyPhoto] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedDay, setSelectedDay] = useState(() => {
    const key = weekdayNames[new Date().getDay()];
    return dayKeys.includes(key) ? key : 'Mon';
  });
  const [updateFilter, setUpdateFilter] = useState('All');
  const scrollRef = useRef(null);

  async function loadSignedInUser(user) {
    const supabase = getSupabaseClient();
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', user.id)
      .single();

    if (profileError) {
      if (profileError.code === 'PGRST116') {
        throw new Error('Your login works, but this account has no student profile yet. Ask your school to check your student profile.');
      }
      throw profileError;
    }
    if (profile.role !== 'student') {
      throw new Error('This account is not a student account.');
    }

    const { data: row, error: applicationError } = await supabase
      .from('id_applications')
      .select('*')
      .eq('user_id', user.id)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (applicationError) throw applicationError;

    let photo = '';
    if (row?.photo_path) {
      const { data: photoData, error: photoError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .createSignedUrl(row.photo_path, 60 * 60);
      if (photoError) throw photoError;
      photo = photoData.signedUrl;
    }

    const savedPreferences = await AsyncStorage.getItem(`${PREFERENCES_KEY}:${user.id}`);
    const preferences = savedPreferences ? JSON.parse(savedPreferences) : {};

    setAccount({
      id: user.id,
      name: profile.full_name,
      email: user.email || '',
      status: 'active',
      createdAt: user.created_at,
    });
    setApplication(mapApplication(row, photo));
    setRemindersOn(preferences.reminders !== false);
    setReadUpdates(Array.isArray(preferences.readUpdates) ? preferences.readUpdates : ['u3']);
    setScreen('home');
    setWelcomeScreen('welcome');
    setLoginEmail(user.email || '');
    setError('');
  }

  useEffect(() => {
    let active = true;
    let subscription;

    async function initialize() {
      try {
        const supabase = getSupabaseClient();
        const { data: authData, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        if (authData.session?.user) await loadSignedInUser(authData.session.user);

        const authSubscription = supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT' && active) {
            setAccount(null);
            setApplication(null);
            setScreen('welcome');
            setWelcomeScreen('welcome');
          }
        });
        subscription = authSubscription.data.subscription;
      } catch (loadError) {
        if (active) setError(loadError.message || 'Could not connect to Supabase.');
      } finally {
        if (active) setReady(true);
      }
    }

    initialize();
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready || !account) return;
    AsyncStorage.setItem(
      `${PREFERENCES_KEY}:${account.id}`,
      JSON.stringify({ reminders: remindersOn, readUpdates }),
    ).catch((storageError) => setError(storageError.message || 'Could not save your preferences.'));
  }, [ready, account, remindersOn, readUpdates]);

  const nextClass = useMemo(() => getNextClass(), []);
  const todayKey = weekdayNames[new Date().getDay()];
  const todayClasses = week[todayKey] || [];
  const unreadCount = updates.filter((update) => !readUpdates.includes(update.id)).length;
  const filteredUpdates = updates.filter((update) => updateFilter === 'All' || update.kind === updateFilter);
  const latestUpdates = updates.slice(0, 2);
  const today = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());
  const nowTime = new Date().toTimeString().slice(0, 5);
  const doneLessons = todayClasses.filter((lesson) => lesson.end <= nowTime).length;

  const approvedId = application?.status === 'approved' ? application : null;
  const avatarPhoto = approvedId?.photo || '';
  const idSub = !application
    ? 'Not applied yet'
    : application.status === 'pending'
      ? 'Pending review'
      : application.status === 'rejected'
        ? 'Needs changes'
        : 'Valid this term';

  function go(nextScreen) {
    if (nextScreen === 'login' && !loginEmail && account?.email) {
      setLoginEmail(account.email);
    }
    setScreen(nextScreen);
    setWelcomeScreen(nextScreen);
    setError('');
    setNotice('');
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function toggleReminders() {
    setRemindersOn((current) => !current);
    setNotice(remindersOn ? 'Class reminders paused.' : 'Class reminders turned on.');
  }

  function toggleRead(id) {
    setReadUpdates((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function markAllRead() {
    setReadUpdates(updates.map((update) => update.id));
  }

  async function registerAccount() {
    const trimmedName = regName.trim();
    const trimmedEmail = regEmail.trim();
    if (!trimmedName) return setError('Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return setError('Enter a valid school email address.');
    if (regPassword.length < 8) return setError('Use a password with at least 8 characters.');

    setAuthBusy(true);
    try {
      const { data, error: signUpError } = await getSupabaseClient().auth.signUp({
        email: trimmedEmail,
        password: regPassword,
        options: { data: { full_name: trimmedName } },
      });
      if (signUpError) throw signUpError;

      setPendingEmail(trimmedEmail);
      setLoginEmail(trimmedEmail);
      setRegName('');
      setRegEmail('');
      setError('');

      if (data.session?.user) {
        await loadSignedInUser(data.session.user);
      } else {
        setScreen('verify');
        setWelcomeScreen('verify');
        setNotice(`Check ${trimmedEmail} for the confirmation link.`);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    } catch (signUpError) {
      setError(signUpError.message || 'Could not create your account.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function resendVerificationEmail() {
    if (!pendingEmail) return setError('Enter your email address and create your account first.');
    setAuthBusy(true);
    try {
      const { error: resendError } = await getSupabaseClient().auth.resend({
        type: 'signup',
        email: pendingEmail,
      });
      if (resendError) throw resendError;
      setError('');
      setNotice(`A new confirmation link was sent to ${pendingEmail}.`);
    } catch (resendError) {
      setError(resendError.message || 'Could not resend the confirmation email.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function verifyAccount() {
    const email = pendingEmail.trim();
    if (!email) return setError('Enter your email address and create your account first.');
    setAuthBusy(true);
    try {
      const supabase = getSupabaseClient();
      if (regPassword) {
        const { data, error: verifyError } = await supabase.auth.signInWithPassword({
          email,
          password: regPassword,
        });
        if (verifyError) throw verifyError;
        if (!data.user) throw new Error('Supabase did not return a signed-in user.');
        setRegPassword('');
        setError('');
        await loadSignedInUser(data.user);
        setNotice('');
      } else {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!sessionData.session?.user) {
          throw new Error(`Open the confirmation link sent to ${email} first. Then tap this button again.`);
        }
        setError('');
        await loadSignedInUser(sessionData.session.user);
        setNotice('');
      }
    } catch (verifyError) {
      setError(verifyError.message || 'Could not verify your email yet.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function signIn() {
    const trimmedEmail = loginEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return setError('Enter a valid school email address.');
    }
    if (!loginPassword) return setError('Enter your password.');
    setAuthBusy(true);
    try {
      const { data, error: signInError } = await getSupabaseClient().auth.signInWithPassword({
        email: trimmedEmail,
        password: loginPassword,
      });
      if (signInError) throw signInError;
      if (!data.user) throw new Error('Supabase did not return a signed-in user.');
      await loadSignedInUser(data.user);
      setLoginPassword('');
      setNotice('');
    } catch (signInError) {
      setError(signInError.message || 'Could not sign in.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    setAuthBusy(true);
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) throw signOutError;
      setAccount(null);
      setApplication(null);
      setScreen('welcome');
      setWelcomeScreen('welcome');
      setLoginPassword('');
      setRegPassword('');
      setApplyPhoto('');
      setNotice('');
      setError('');
    } catch (signOutError) {
      setError(signOutError.message || 'Could not sign out.');
    } finally {
      setAuthBusy(false);
    }
  }

  function startApplication() {
    setApplyName(application?.name || account.name);
    setApplyYear(application?.yearOfStudy || yearsOfStudy[0]);
    setApplyStudentNo(application?.studentNo || '');
    setApplyPhoto(application?.photo || '');
    go('apply');
  }

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return setError('Photo library access is needed to add your ID photo.');
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.5,
      base64: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    const uri = asset.base64
      ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
      : asset.uri;
    setApplyPhoto(uri);
    setError('');
  }

  async function submitApplication() {
    const trimmedName = applyName.trim();
    if (!trimmedName) return setError('Enter the full name for your student ID.');
    const studentNo = applyStudentNo.trim().toUpperCase();
    if (!/^ST-\d{4}$/.test(studentNo)) return setError('Enter your student number in ST-#### format, for example ST-2041.');
    if (!applyPhoto) return setError('Add a photo for your student ID.');

    const photoMatch = /^data:(image\/(?:jpeg|png));base64,([\s\S]+)$/.exec(applyPhoto);
    if (!photoMatch) {
      return setError('Could not read the selected photo. Please choose a JPG or PNG image again.');
    }

    setApplicationBusy(true);
    let uploadedPath = null;
    const supabase = getSupabaseClient();
    const storage = supabase.storage.from(PHOTO_BUCKET);
    try {
      const extension = photoMatch[1] === 'image/png' ? 'png' : 'jpg';
      uploadedPath = `${account.id}/${Date.now()}-${randomCode(8)}.${extension}`;
      const { error: uploadError } = await storage.upload(uploadedPath, decode(photoMatch[2]), {
        contentType: photoMatch[1],
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data: row, error: insertError } = await supabase
        .from('id_applications')
        .insert({
          user_id: account.id,
          full_name: trimmedName,
          student_number: studentNo,
          year_of_study: applyYear,
          photo_path: uploadedPath,
        })
        .select('*')
        .single();

      if (insertError) {
        const { error: cleanupError } = await storage.remove([uploadedPath]);
        if (cleanupError) {
          throw new Error(`${insertError.message} The uploaded photo could not be removed: ${cleanupError.message}`);
        }
        throw insertError;
      }

      const { data: photoData, error: photoError } = await storage.createSignedUrl(uploadedPath, 60 * 60);
      setApplication(mapApplication(row, photoError ? applyPhoto : photoData.signedUrl));
      setScreen('id');
      setNotice('Application submitted. The school office will review it.');
      setError(photoError?.message || '');
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } catch (submitError) {
      setError(submitError.message || 'Could not submit your ID application.');
    } finally {
      setApplicationBusy(false);
    }
  }

  async function copyStudentId(id) {
    try {
      await Clipboard.setStringAsync(id);
      setError('');
      setNotice('Student number copied to clipboard.');
    } catch {
      setError('Could not access the clipboard.');
      setNotice('');
    }
  }

  async function shareStudentId() {
    if (!approvedId) return;
    try {
      await Share.share({ message: `My Visualr student number is ${approvedId.studentNo}.` });
    } catch {
      setError('Could not open the share sheet.');
    }
  }

  function showToday() {
    const key = weekdayNames[new Date().getDay()];
    setSelectedDay(dayKeys.includes(key) ? key : 'Mon');
    setView('day');
  }

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={C.purpleDeep} />
      </View>
    );
  }

  if (!account) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.app}>
            {welcomeScreen === 'welcome' && (
              <ScrollView ref={scrollRef} contentContainerStyle={styles.welcomeContent}>
                <View style={styles.brandRow}>
                  <View style={styles.brand}>
                    <View style={styles.brandMark}><Text style={styles.brandMarkText}>V</Text></View>
                    <Text style={styles.brandText}>Visualr</Text>
                  </View>
                  <Text style={styles.brandTag}>STUDENT APP</Text>
                </View>

                <View style={styles.welcomeCopy}>
                  <Text style={styles.tag}>YOUR SCHOOL DAY, IN YOUR POCKET</Text>
                  <Text style={styles.welcomeTitle}>Join us for an exciting learning adventure.</Text>
                  <Text style={styles.welcomeBody}>
                    Sign in to see your timetable, class reminders and school updates. Apply for your student ID
                    whenever you are ready.
                  </Text>
                  <PrimaryButton label="Sign in" onPress={() => go('login')} />
                  <PrimaryButton label="Create an account" ghost onPress={() => go('register')} />
                  <Text style={styles.fineprint}>We email you a confirmation link when you create an account.</Text>
                </View>

                <View pointerEvents="none" style={styles.orbA} />
                <View pointerEvents="none" style={styles.orbB} />
                <View pointerEvents="none" style={styles.orbC} />
              </ScrollView>
            )}

            {welcomeScreen === 'login' && (
              <ScrollView ref={scrollRef} contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
                <ScreenHeader eyebrow="STUDENT SIGN IN" title="Welcome back" onBack={() => go('welcome')}>
                  <View style={styles.headerSpacer} />
                </ScreenHeader>
                <Text style={styles.formIntro}>
                  Sign in with the school email and password for your student account.
                </Text>
                <Field label="School email">
                  <TextInput
                    value={loginEmail}
                    onChangeText={(value) => {
                      setLoginEmail(value);
                      if (error) setError('');
                    }}
                    placeholder="you@school.edu"
                    placeholderTextColor={C.muted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    style={styles.input}
                  />
                </Field>
                <Field label="Password">
                  <TextInput
                    value={loginPassword}
                    onChangeText={(value) => {
                      setLoginPassword(value);
                      if (error) setError('');
                    }}
                    placeholder="At least 8 characters"
                    placeholderTextColor={C.muted}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="current-password"
                    onSubmitEditing={signIn}
                    style={styles.input}
                  />
                </Field>
                {error ? <Text style={styles.formError}>{error}</Text> : null}
                <PrimaryButton label="Sign in" onPress={signIn} />
                <Pressable onPress={() => go('register')} style={styles.linkButton}>
                  <Text style={styles.linkButtonText}>New student? Create an account</Text>
                </Pressable>
                <View style={styles.note}>
                  <Text style={styles.noteMark}>i</Text>
                  <Text style={styles.noteText}>
                    If you do not have an account yet, create one first and confirm your email address.
                  </Text>
                </View>
              </ScrollView>
            )}

            {welcomeScreen === 'register' && (
              <ScrollView ref={scrollRef} contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
                <ScreenHeader eyebrow="STUDENT ACCOUNT" title="Create your account" onBack={() => go('welcome')}>
                  <View style={styles.headerSpacer} />
                </ScreenHeader>
                <Text style={styles.formIntro}>
                  Create your account first. Your student ID is a separate application you start from the ID tab.
                </Text>
                <Field label="Full name">
                  <TextInput
                    value={regName}
                    onChangeText={setRegName}
                    placeholder="e.g. Amara Johnson"
                    placeholderTextColor={C.muted}
                    autoComplete="name"
                    style={styles.input}
                  />
                </Field>
                <Field label="School email">
                  <TextInput
                    value={regEmail}
                    onChangeText={setRegEmail}
                    placeholder="you@school.edu"
                    placeholderTextColor={C.muted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    style={styles.input}
                  />
                </Field>
                <Field label="Password">
                  <TextInput
                    value={regPassword}
                    onChangeText={setRegPassword}
                    secureTextEntry
                    autoComplete="new-password"
                    style={styles.input}
                  />
                </Field>
                <View style={styles.note}>
                  <Text style={styles.noteMark}>i</Text>
                  <Text style={styles.noteText}>
                    Creating an account does not create a student record, student number, or ID. Those are handled by
                    the school.
                  </Text>
                </View>
                {error ? <Text style={styles.formError}>{error}</Text> : null}
                <PrimaryButton
                  label={authBusy ? 'Creating account...' : 'Create my account'}
                  disabled={authBusy}
                  onPress={registerAccount}
                />
                <Text style={styles.fineprint}>You can apply for your student ID after signing in.</Text>
              </ScrollView>
            )}

            {welcomeScreen === 'verify' && (
              <ScrollView ref={scrollRef} contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
                <ScreenHeader eyebrow="EMAIL VERIFICATION" title="Verify your email" onBack={() => go('register')}>
                  <View style={styles.headerSpacer} />
                </ScreenHeader>
                <Text style={styles.formIntro}>
                  {pendingEmail
                    ? `We sent a confirmation link to ${pendingEmail}. Open the link in your email, then tap the button below.`
                    : 'We sent a confirmation link to your email. Open the link in your email, then tap the button below.'}
                </Text>
                {notice ? <Text style={styles.noteText}>{notice}</Text> : null}
                {error ? <Text style={styles.formError}>{error}</Text> : null}
                <PrimaryButton
                  label={authBusy ? 'Checking...' : 'I confirmed my email'}
                  disabled={authBusy}
                  onPress={verifyAccount}
                />
                <Pressable onPress={resendVerificationEmail} disabled={authBusy} style={styles.linkButton}>
                  <Text style={styles.linkButtonText}>Resend confirmation email</Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const firstName = account.name.split(/\s+/)[0];

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.app}>
          <ScrollView
            ref={scrollRef}
            style={styles.screen}
            contentContainerStyle={styles.screenContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {screen === 'home' && (
              <>
                <View style={styles.header}>
                  <View style={styles.headerTop}>
                    <View style={styles.headerSpacer} />
                    <View style={styles.headerActions}>
                      <RoundButton icon="notifications-outline" label="School updates" onPress={() => go('updates')} />
                      {unreadCount > 0 && <View style={styles.headerDot} />}
                      <Avatar photo={avatarPhoto} name={account.name} onPress={() => go('id')} />
                    </View>
                  </View>
                  <Text style={styles.headerEyebrow}>{today}</Text>
                  <Text style={styles.headerTitle}>Hi, {firstName}</Text>
                </View>

                {!application && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={startApplication}
                    style={({ pressed }) => [styles.idPrompt, pressed && styles.pressed]}
                  >
                    <View style={styles.idPromptIcon}><Icon name="card-outline" size={20} color={C.purpleDeep} /></View>
                    <View style={styles.idPromptCopy}>
                      <Text style={styles.idPromptTitle}>Get your student ID</Text>
                      <Text style={styles.idPromptText}>Add your photo and student number — the school office reviews it.</Text>
                    </View>
                    <Icon name="chevron-forward" size={18} color={C.muted} />
                  </Pressable>
                )}

                <Pressable
                  accessibilityRole="button"
                  onPress={() => go('schedule')}
                  style={({ pressed }) => [styles.nextCard, pressed && styles.pressed]}
                >
                  <View style={styles.nextTop}>
                    <View style={styles.nextLabelRow}>
                      <Icon name="time-outline" size={13} color="rgba(255,255,255,0.85)" />
                      <Text style={styles.nextLabel}>UP NEXT</Text>
                    </View>
                    {nextClass?.isToday && nextClass.minutesAway <= 90 && (
                      <View style={styles.nextChip}>
                        <Text style={styles.nextChipText}>in {nextClass.minutesAway} min</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.nextSubject}>{nextClass ? nextClass.subject : 'No lessons scheduled'}</Text>
                  <Text style={styles.nextMeta}>
                    {nextClass
                      ? `${nextClass.isToday ? 'Today' : nextClass.day} · ${nextClass.time}–${nextClass.end}`
                      : 'Enjoy your break'}
                  </Text>
                  <Text style={styles.nextMetaSoft}>
                    {nextClass ? `${nextClass.teacher} · ${nextClass.room}` : `${todayClasses.length} lessons today`}
                  </Text>
                </Pressable>

                <View style={styles.progressCard}>
                  <View style={styles.progressHead}>
                    <Text style={styles.progressTitle}>Today’s lessons</Text>
                    <Text style={styles.progressCount}>{doneLessons} of {todayClasses.length} done</Text>
                  </View>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${todayClasses.length ? (doneLessons / todayClasses.length) * 100 : 0}%` },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.sectionHead}>
                  <Text style={styles.sectionTitle}>Today <Text style={styles.count}>{todayClasses.length}</Text></Text>
                  <Pressable onPress={() => go('schedule')} style={styles.textButton}>
                    <Text style={styles.textButtonText}>Full week ›</Text>
                  </Pressable>
                </View>

                {todayClasses.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No classes today</Text>
                    <Text style={styles.emptyText}>Your next lesson is on {nextClass ? nextClass.day : 'Monday'}.</Text>
                  </View>
                ) : (
                  todayClasses.map((lesson) => (
                    <LessonCard key={`${lesson.time}-${lesson.subject}`} lesson={lesson} day={todayKey} nowTime={nowTime} />
                  ))
                )}

                <View style={[styles.sectionHead, styles.spaced]}>
                  <Text style={styles.sectionTitle}>Updates {unreadCount > 0 && <Text style={styles.count}>{unreadCount}</Text>}</Text>
                  <Pressable onPress={() => go('updates')} style={styles.textButton}>
                    <Text style={styles.textButtonText}>See all ›</Text>
                  </Pressable>
                </View>

                {latestUpdates.map((update) => (
                  <UpdateCard key={update.id} update={update} compact onPress={() => go('updates')} />
                ))}

                <View style={styles.reminderCard}>
                  <View style={styles.reminderCopy}>
                    <View style={styles.reminderIcon}><Icon name="notifications-outline" size={17} color={C.ink} /></View>
                    <View style={styles.reminderText}>
                      <Text style={styles.reminderTitle}>Class reminders</Text>
                      <Text style={styles.reminderSub}>Get a nudge 10 minutes before each lesson.</Text>
                    </View>
                  </View>
                  <Switch
                    value={remindersOn}
                    onValueChange={toggleReminders}
                    trackColor={{ false: '#dcd8e6', true: C.purple }}
                    thumbColor="#fff"
                  />
                </View>
                {notice ? <Text style={styles.notice}>{notice}</Text> : null}
              </>
            )}

            {screen === 'schedule' && (
              <>
                <View style={styles.header}>
                  <View style={styles.headerTop}>
                    <View style={styles.headerSpacer} />
                    <View style={styles.headerActions}>
                      <RoundButton icon="calendar-outline" label="Show today's timetable" onPress={showToday} />
                      <Avatar photo={avatarPhoto} name={account.name} onPress={() => go('id')} />
                    </View>
                  </View>
                  <Text style={styles.headerEyebrow}>THIS WEEK</Text>
                  <Text style={styles.headerTitle}>Timetable</Text>
                </View>

                <View style={styles.viewSwitch}>
                  {['week', 'day'].map((mode) => (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      onPress={() => setView(mode)}
                      style={[styles.viewSwitchButton, view === mode && styles.viewSwitchButtonActive]}
                    >
                      <Text style={[styles.viewSwitchText, view === mode && styles.viewSwitchTextActive]}>
                        {mode === 'week' ? 'Week' : 'Day'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {view === 'week' ? (
                  <View style={styles.weekCard}>
                    <View style={styles.weekHead}>
                      <View style={styles.weekTimeGutter} />
                      {dayKeys.map((day) => (
                        <Text key={day} style={[styles.weekDay, todayKey === day && styles.weekDayToday]}>{day}</Text>
                      ))}
                    </View>
                    <View style={styles.weekBody}>
                      <View style={styles.timeCol}>
                        {hourMarks.map((hour) => (
                          <Text
                            key={hour}
                            style={[
                              styles.timeLabel,
                              { top: `${((hour * 60 - GRID_START) / (GRID_END - GRID_START)) * 100}%` },
                            ]}
                          >
                            {String(hour).padStart(2, '0')}:00
                          </Text>
                        ))}
                      </View>
                      {dayKeys.map((day) => (
                        <View style={styles.dayCol} key={day}>
                          {week[day].map((lesson) => {
                            const tone = toneColors[lessonTone(lesson.subject)];
                            return (
                              <View
                                key={`${day}-${lesson.time}-${lesson.subject}`}
                                style={[
                                  styles.slot,
                                  {
                                    backgroundColor: tone.bg,
                                    top: `${((minutesOf(lesson.time) - GRID_START) / (GRID_END - GRID_START)) * 100}%`,
                                    height: `${((minutesOf(lesson.end) - minutesOf(lesson.time)) / (GRID_END - GRID_START)) * 100}%`,
                                  },
                                ]}
                              >
                                <Text numberOfLines={1} style={[styles.slotSubject, { color: tone.text }]}>
                                  {shortSubject(lesson.subject)}
                                </Text>
                                <Text numberOfLines={1} style={styles.slotRoom}>{lesson.room}</Text>
                              </View>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayTabs}>
                      {dayKeys.map((day) => (
                        <Pressable
                          key={day}
                          onPress={() => setSelectedDay(day)}
                          style={[styles.dayTab, selectedDay === day && styles.dayTabActive]}
                        >
                          <Text style={[styles.dayTabText, selectedDay === day && styles.dayTabTextActive]}>{day}</Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                    <Text style={styles.dayCaption}>
                      {selectedDay === todayKey ? 'Today' : selectedDay} · {week[selectedDay].length} lessons
                    </Text>
                    {week[selectedDay].map((lesson) => {
                      const tone = toneColors[lessonTone(lesson.subject)];
                      const current = isLessonNow(lesson, selectedDay);
                      return (
                        <View key={`${lesson.time}-${lesson.subject}`} style={styles.dayLesson}>
                          <View style={[styles.daySwatch, { backgroundColor: tone.bg }]} />
                          <View style={styles.dayLessonMain}>
                            <Text style={styles.dayLessonTime}>{lesson.time} – {lesson.end}</Text>
                            <Text style={styles.dayLessonSubject}>{lesson.subject}</Text>
                            <Text style={styles.dayLessonMeta}>{lesson.room} · {lesson.teacher}</Text>
                          </View>
                          {current && (
                            <View style={styles.nowTag}>
                              <Text style={styles.nowTagText}>Now</Text>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </>
                )}

                <View style={styles.reminderCard}>
                  <View style={styles.reminderCopy}>
                    <View style={styles.reminderIcon}><Icon name="notifications-outline" size={17} color={C.ink} /></View>
                    <View style={styles.reminderText}>
                      <Text style={styles.reminderTitle}>Reminders {remindersOn ? 'on' : 'paused'}</Text>
                      <Text style={styles.reminderSub}>10 minutes before every lesson.</Text>
                    </View>
                  </View>
                  <Switch
                    value={remindersOn}
                    onValueChange={toggleReminders}
                    trackColor={{ false: '#dcd8e6', true: C.purple }}
                    thumbColor="#fff"
                  />
                </View>
              </>
            )}

            {screen === 'updates' && (
              <>
                <View style={styles.header}>
                  <View style={styles.headerTop}>
                    <View style={styles.headerSpacer} />
                    <View style={styles.headerActions}>
                      <Avatar photo={avatarPhoto} name={account.name} onPress={() => go('id')} />
                    </View>
                  </View>
                  <Text style={styles.headerEyebrow}>{unreadCount > 0 ? `${unreadCount} UNREAD` : 'ALL CAUGHT UP'}</Text>
                  <Text style={styles.headerTitle}>Updates</Text>
                </View>

                <View style={styles.chipRow}>
                  {['All', 'School', 'Class', 'Reminder'].map((filter) => (
                    <Pressable
                      key={filter}
                      onPress={() => setUpdateFilter(filter)}
                      style={[styles.chip, updateFilter === filter && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, updateFilter === filter && styles.chipTextActive]}>{filter}</Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.feedTools}>
                  <Text style={styles.feedCount}>{filteredUpdates.length} posts</Text>
                  {unreadCount > 0 && (
                    <Pressable onPress={markAllRead} style={styles.textButton}>
                      <Text style={styles.textButtonText}>Mark all read</Text>
                    </Pressable>
                  )}
                </View>

                {filteredUpdates.map((update) => (
                  <UpdateCard
                    key={update.id}
                    update={update}
                    unread={!readUpdates.includes(update.id)}
                    onPress={() => toggleRead(update.id)}
                  />
                ))}
                <Text style={styles.fineprint}>Tap an update to mark it read or unread.</Text>
              </>
            )}

            {screen === 'apply' && (
              <>
                <ScreenHeader
                  eyebrow="STUDENT ID"
                  title={application?.status === 'rejected' ? 'Update application' : 'Apply for an ID'}
                  onBack={() => go('id')}
                >
                  <View style={styles.headerSpacer} />
                </ScreenHeader>

                <Text style={styles.formIntro}>
                  The school office reviews every ID application. You need your name, student number, year of study and
                  a photo.
                </Text>

                <Field label="Full name">
                  <TextInput
                    value={applyName}
                    onChangeText={setApplyName}
                    placeholder="e.g. Amara Johnson"
                    placeholderTextColor={C.muted}
                    style={styles.input}
                  />
                </Field>

                <Field label="Student number">
                  <TextInput
                    value={applyStudentNo}
                    onChangeText={(value) => setApplyStudentNo(value.toUpperCase())}
                    placeholder="ST-2041"
                    placeholderTextColor={C.muted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    style={styles.input}
                  />
                </Field>

                <Field label="Year of study">
                  <View style={styles.yearRow}>
                    {yearsOfStudy.map((year) => (
                      <Pressable
                        key={year}
                        onPress={() => setApplyYear(year)}
                        style={[styles.yearChip, applyYear === year && styles.yearChipActive]}
                      >
                        <Text style={[styles.yearChipText, applyYear === year && styles.yearChipTextActive]}>{year}</Text>
                      </Pressable>
                    ))}
                  </View>
                </Field>

                <View style={styles.photoBox}>
                  <View style={[styles.photoPreview, !applyPhoto && styles.photoPreviewEmpty]}>
                    {applyPhoto ? (
                      <Image source={{ uri: applyPhoto }} style={styles.photoImage} />
                    ) : (
                      <Text style={styles.photoPlaceholder}>PHOTO</Text>
                    )}
                  </View>
                  <View style={styles.photoCopy}>
                    <Text style={styles.photoTitle}>Photo for your ID</Text>
                    <Text style={styles.photoSub}>Required · JPG or PNG, max 5 MB</Text>
                    <View style={styles.photoActions}>
                      <Pressable onPress={pickPhoto} style={styles.photoButton}>
                        <Text style={styles.photoButtonText}>{applyPhoto ? 'Replace photo' : 'Choose photo'}</Text>
                      </Pressable>
                      {applyPhoto ? (
                        <Pressable onPress={() => setApplyPhoto('')} style={styles.linkButton}>
                          <Text style={styles.linkButtonText}>Remove</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={styles.note}>
                  <Text style={styles.noteMark}>i</Text>
                  <Text style={styles.noteText}>
                    Use the student number the school issued you at admission. The school office checks it against your
                    record before approving this application.
                  </Text>
                </View>

                {application?.status === 'rejected' && application.corrections ? (
                  <View style={styles.correctionBox}>
                    <Text style={styles.correctionLabel}>Correction from the school office</Text>
                    <Text style={styles.correctionText}>{application.corrections}</Text>
                  </View>
                ) : null}

                {error ? <Text style={styles.formError}>{error}</Text> : null}

                <PrimaryButton
                  label={application?.status === 'rejected' ? 'Resubmit application' : 'Submit application'}
                  onPress={submitApplication}
                />
                <Text style={styles.fineprint}>Your application stays pending until the school office reviews it.</Text>
              </>
            )}

            {screen === 'id' && (
              <>
                <View style={styles.header}>
                  <View style={styles.headerTop}>
                    <View style={styles.headerSpacer} />
                    <View style={styles.headerActions}>
                      <RoundButton icon="create-outline" label="Edit student ID application" onPress={startApplication} />
                      <RoundButton icon="log-out-outline" label="Sign out" onPress={signOut} />
                    </View>
                  </View>
                  <Text style={styles.headerEyebrow}>STUDENT ACCOUNT</Text>
                  <Text style={styles.headerTitle}>My profile</Text>
                  <Text style={styles.profileHeaderSub}>{application?.yearOfStudy || 'No class assigned yet'}</Text>
                </View>

                <View style={styles.profileCard}>
                  <View style={styles.profileTop}>
                    <View style={styles.profileAvatar}>
                      {avatarPhoto ? (
                        <Image source={{ uri: avatarPhoto }} style={styles.profileAvatarImage} />
                      ) : (
                        <Text style={styles.profileAvatarText}>{initials(account.name)}</Text>
                      )}
                    </View>
                    <View style={styles.profileMain}>
                      <Text style={styles.profileName}>{account.name}</Text>
                      <Text style={styles.profileYear}>{application?.yearOfStudy || 'Student account'}</Text>
                    </View>
                  </View>
                  <View style={styles.profileChips}>
                    <View style={styles.softPill}><Text style={styles.softPillText}>{application?.studentNo || 'No student number'}</Text></View>
                    <View style={styles.softPill}><Text style={styles.softPillText}>{idSub}</Text></View>
                  </View>
                </View>

                {!application && (
                  <View style={styles.emptyIdCard}>
                    <View style={styles.emptyMark}><Text style={styles.emptyMarkText}>ID</Text></View>
                    <Text style={styles.emptyTitle}>No student ID yet</Text>
                    <Text style={styles.emptyText}>
                      Apply for your student ID so the school office can review your photo and year of study, then send
                      your QR code.
                    </Text>
                    <PrimaryButton label="Apply for a student ID" onPress={startApplication} />
                  </View>
                )}

                {application?.status === 'pending' && (
                  <>
                    <View style={styles.statusCard}>
                      <View style={styles.statusTop}>
                        <View style={styles.statusBadge}><Text style={styles.statusBadgeText}>Pending review</Text></View>
                        <Text style={styles.statusWhen}>Submitted {formatDate(application.submittedAt)}</Text>
                      </View>
                      <View style={styles.statusBody}>
                        <View style={styles.statusPhoto}>
                          {application.photo ? (
                            <Image source={{ uri: application.photo }} style={styles.statusPhotoImage} />
                          ) : (
                            <Text style={styles.statusPhotoText}>{initials(application.name)}</Text>
                          )}
                        </View>
                        <View style={styles.statusDetails}>
                          <Text style={styles.statusName}>{application.name}</Text>
                          <Text style={styles.statusYear}>{application.yearOfStudy}</Text>
                          <Text style={styles.idLabel}>STUDENT NUMBER</Text>
                          <Text style={styles.idNumber}>{application.studentNo || '—'}</Text>
                          <Text style={styles.idLabel}>APPLICATION</Text>
                          <Text style={styles.idNumber}>{application.applicationNo}</Text>
                        </View>
                      </View>
                      <Text style={styles.statusNote}>
                        The school office is checking your name, student number, year of study and photo. Your QR code
                        appears here once your application is approved.
                      </Text>
                    </View>

                    <View style={styles.reviewDemo}>
                      <Text style={styles.reviewDemoLabel}>School office review</Text>
                      <Text style={styles.reviewDemoText}>
                        This application stays pending until an administrator checks the student number against your
                        school record and approves it. The admin app is not connected to this preview, so approval never
                        arrives on its own.
                      </Text>
                      <PrimaryButton ghost label="Preview approved ID (demo)" onPress={previewApprovedId} />
                    </View>
                  </>
                )}

                {application?.status === 'rejected' && (
                  <>
                    <View style={[styles.statusCard, styles.statusCardRejected]}>
                      <View style={styles.statusTop}>
                        <View style={[styles.statusBadge, styles.statusBadgeRejected]}>
                          <Text style={[styles.statusBadgeText, styles.statusBadgeTextRejected]}>Needs changes</Text>
                        </View>
                        <Text style={styles.statusWhen}>Reviewed {formatDate(application.reviewedAt)}</Text>
                      </View>
                      <View style={styles.statusBody}>
                        <View style={styles.statusPhoto}>
                          {application.photo ? (
                            <Image source={{ uri: application.photo }} style={styles.statusPhotoImage} />
                          ) : (
                            <Text style={styles.statusPhotoText}>{initials(application.name)}</Text>
                          )}
                        </View>
                        <View style={styles.statusDetails}>
                          <Text style={styles.statusName}>{application.name}</Text>
                          <Text style={styles.statusYear}>{application.yearOfStudy}</Text>
                          <Text style={styles.idLabel}>STUDENT NUMBER</Text>
                          <Text style={styles.idNumber}>{application.studentNo || '—'}</Text>
                          <Text style={styles.idLabel}>APPLICATION</Text>
                          <Text style={styles.idNumber}>{application.applicationNo}</Text>
                        </View>
                      </View>
                      <View style={styles.correctionBox}>
                        <Text style={styles.correctionLabel}>Correction from the school office</Text>
                        <Text style={styles.correctionText}>{application.corrections}</Text>
                      </View>
                    </View>
                    <PrimaryButton label="Update and resubmit" onPress={startApplication} />
                  </>
                )}

                {approvedId && (
                  <>
                    <View style={styles.idSheet}>
                      <View style={styles.sheetTop}>
                        <View style={styles.sheetBrand}>
                          <View style={styles.sheetMark}><Text style={styles.sheetMarkText}>V</Text></View>
                          <Text style={styles.sheetBrandText}>VISUALR</Text>
                        </View>
                        <Text style={styles.sheetKind}>VIRTUAL STUDENT ID</Text>
                      </View>

                      <View style={styles.sheetBody}>
                        <View style={styles.sheetPhoto}>
                          {approvedId.photo ? (
                            <Image source={{ uri: approvedId.photo }} style={styles.sheetPhotoImage} />
                          ) : (
                            <Text style={styles.sheetPhotoText}>{initials(approvedId.name)}</Text>
                          )}
                        </View>
                        <View style={styles.sheetDetails}>
                          <Text style={styles.sheetName}>{approvedId.name}</Text>
                          <Text style={styles.sheetYear}>{approvedId.yearOfStudy}</Text>
                          <Text style={styles.idLabel}>STUDENT NUMBER</Text>
                          <Text style={styles.idNumber}>{approvedId.studentNo}</Text>
                        </View>
                      </View>

                      <View style={styles.sheetQr}>
                        <QRCode value={approvedId.qrValue || 'visualr-student-demo'} size={124} backgroundColor="#fff" />
                      </View>

                      <Text style={styles.sheetFoot}>
                        Issued {formatDate(approvedId.reviewedAt || approvedId.submittedAt)} · Valid this term
                      </Text>
                    </View>

                    <View style={styles.actionRow}>
                      <View style={styles.actionButton}>
                        <PrimaryButton label="Share ID" onPress={shareStudentId} />
                      </View>
                      <View style={styles.actionButton}>
                        <PrimaryButton ghost label="Copy number" onPress={() => copyStudentId(approvedId.studentNo)} />
                      </View>
                    </View>

                    <Text style={styles.fineprint}>Demo only — this ID was rendered locally, not issued by the school office.</Text>
                    <Pressable onPress={returnToPending} style={styles.linkButton}>
                      <Text style={styles.linkButtonText}>Back to pending review</Text>
                    </Pressable>
                  </>
                )}

                <View style={styles.metaCard}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Year of study</Text>
                    <Text style={styles.metaValue}>{application?.yearOfStudy || 'Not set'}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>School email</Text>
                    <Text numberOfLines={1} style={styles.metaValue}>{account.email}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Reminders</Text>
                    <Text style={styles.metaValue}>{remindersOn ? 'On · 10 min before' : 'Paused'}</Text>
                  </View>
                </View>

                {notice ? <Text style={styles.notice}>{notice}</Text> : null}
                {error ? <Text style={styles.formError}>{error}</Text> : null}

                <PrimaryButton label="Sign out" ghost onPress={signOut} />
                <Pressable onPress={resetAccount} style={styles.linkButton}>
                  <Text style={styles.dangerLink}>Remove account from this device</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
          <TabBar screen={screen} unreadCount={unreadCount} onNavigate={go} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  safe: { flex: 1, backgroundColor: C.bg },
  app: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  screen: { flex: 1 },
  screenContent: { paddingHorizontal: 18, paddingBottom: 28 },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.45 },

  welcomeContent: { flexGrow: 1, padding: 22, backgroundColor: C.bg, justifyContent: 'space-between', overflow: 'hidden' },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 26, height: 26, borderRadius: 8, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  brandText: { fontSize: 17, fontWeight: '700', color: C.ink },
  brandTag: { fontSize: 10, letterSpacing: 1.4, fontWeight: '700', color: C.muted },
  welcomeCopy: { gap: 14, marginTop: 60 },
  tag: { fontSize: 10, letterSpacing: 1.6, fontWeight: '700', color: C.purpleDeep },
  welcomeTitle: { fontSize: 34, fontWeight: '800', lineHeight: 38, color: C.ink },
  welcomeBody: { fontSize: 14, lineHeight: 21, color: '#5d5870' },
  orbA: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#e6e1ff', top: -70, right: -60 },
  orbB: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: '#d9f2e1', bottom: -40, left: -50 },
  orbC: { position: 'absolute', width: 70, height: 70, borderRadius: 35, backgroundColor: C.purpleSoft, bottom: 140, right: 24 },

  header: { paddingTop: 8, paddingBottom: 12 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 38 },
  headerSpacer: { width: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerDot: { position: 'absolute', top: 9, right: 50, width: 8, height: 8, borderRadius: 4, backgroundColor: '#e05b5b' },
  headerEyebrow: { fontSize: 10, letterSpacing: 1.5, fontWeight: '700', color: C.muted, marginTop: 12 },
  headerTitle: { fontSize: 27, fontWeight: '800', color: C.ink, marginTop: 2 },
  profileHeaderSub: { fontSize: 13, color: C.muted, marginTop: 2 },
  roundButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  roundButtonLight: { backgroundColor: '#fff' },
  avatar: { backgroundColor: C.purpleSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { fontWeight: '800', fontSize: 13, color: '#4f3fb8' },

  primaryButton: { backgroundColor: C.ink, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 10 },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  ghostButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  ghostButtonText: { color: C.ink, fontWeight: '700', fontSize: 14 },

  field: { gap: 6, marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#5d5870' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: C.ink },
  formIntro: { fontSize: 13, lineHeight: 20, color: '#5d5870', marginBottom: 18 },
  note: { flexDirection: 'row', gap: 10, backgroundColor: '#f0edff', borderRadius: 12, padding: 12, marginBottom: 16 },
  noteMark: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.purpleDeep, color: '#fff', textAlign: 'center', fontSize: 11, fontWeight: '800', lineHeight: 18, overflow: 'hidden' },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18, color: '#4f3fb8' },
  formError: { color: C.danger, fontSize: 12, marginBottom: 10 },
  fineprint: { fontSize: 11, color: C.muted, textAlign: 'center', marginTop: 12, lineHeight: 16 },
  linkButton: { paddingVertical: 10, alignItems: 'center' },
  linkButtonText: { fontSize: 13, fontWeight: '600', color: C.purpleDeep },
  dangerLink: { fontSize: 13, fontWeight: '600', color: C.danger },
  notice: { fontSize: 12, color: C.purpleDeep, textAlign: 'center', marginTop: 12 },

  correctionBox: { backgroundColor: '#fff2e8', borderRadius: 12, padding: 12, marginBottom: 14 },
  correctionLabel: { fontSize: 11, fontWeight: '700', color: '#9d5226', marginBottom: 4 },
  correctionText: { fontSize: 12, lineHeight: 18, color: '#7b3f1c' },
  previewCode: { fontSize: 24, fontWeight: '800', letterSpacing: 4, color: C.ink, textAlign: 'center', marginTop: 4 },

  idPrompt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 6, borderWidth: 1, borderColor: C.line },
  idPromptIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#f0edff', alignItems: 'center', justifyContent: 'center' },
  idPromptCopy: { flex: 1 },
  idPromptTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  idPromptText: { fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 15 },

  nextCard: { backgroundColor: '#241f3d', borderRadius: 18, padding: 16, marginTop: 12 },
  nextTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nextLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nextLabel: { fontSize: 10, letterSpacing: 1.4, fontWeight: '700', color: 'rgba(255,255,255,0.85)' },
  nextChip: { backgroundColor: C.green, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  nextChipText: { fontSize: 10, fontWeight: '700', color: '#1f6b35' },
  nextSubject: { fontSize: 22, fontWeight: '800', color: '#fff', marginTop: 12 },
  nextMeta: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  nextMetaSoft: { fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 2 },

  progressCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginTop: 12, borderWidth: 1, borderColor: C.line },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  progressCount: { fontSize: 11, color: C.muted },
  progressBar: { height: 6, borderRadius: 3, backgroundColor: '#efecf5', marginTop: 10, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: C.purple },

  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  spaced: { marginTop: 24 },
  count: { fontSize: 12, fontWeight: '700', color: C.purpleDeep },
  textButton: { paddingVertical: 4 },
  textButtonText: { fontSize: 12, fontWeight: '600', color: C.purpleDeep },

  emptyCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: C.line },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 4 },
  emptyText: { fontSize: 12, color: C.muted, lineHeight: 18 },

  lessonCard: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: C.line },
  lessonCardPast: { opacity: 0.65 },
  lessonCardNow: { borderColor: C.purple },
  lessonTime: { alignItems: 'center', width: 46, gap: 2 },
  lessonTimeText: { fontSize: 10, fontWeight: '700', color: '#5d5870' },
  lessonDash: { width: 10, height: 2, borderRadius: 1, backgroundColor: C.line, marginVertical: 1 },
  lessonBody: { flex: 1 },
  lessonSubject: { fontSize: 14, fontWeight: '700', color: C.ink },
  lessonRoom: { fontSize: 11, color: C.muted, marginTop: 1 },
  lessonTeacherRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  teacherAvatar: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  teacherAvatarText: { fontSize: 8, fontWeight: '800' },
  lessonTeacher: { fontSize: 11, color: '#5d5870' },
  nowTag: { backgroundColor: C.green, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  nowTagText: { fontSize: 10, fontWeight: '700', color: '#1f6b35' },

  updateCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: C.line },
  updateCardCompact: { marginBottom: 8 },
  updateCardUnread: { borderColor: C.purpleSoft },
  updateTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kindChip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  kindChipText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4 },
  updateWhen: { flex: 1, fontSize: 10, color: C.muted, textAlign: 'right' },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.purpleDeep },
  updateTitle: { fontSize: 13, fontWeight: '700', color: C.ink, marginTop: 8, lineHeight: 18 },
  updateBody: { fontSize: 12, color: '#5d5870', marginTop: 4, lineHeight: 18 },

  reminderCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 18, borderWidth: 1, borderColor: C.line },
  reminderCopy: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  reminderIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#f0edff', alignItems: 'center', justifyContent: 'center' },
  reminderText: { flex: 1 },
  reminderTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  reminderSub: { fontSize: 11, color: C.muted, marginTop: 1 },

  viewSwitch: { flexDirection: 'row', backgroundColor: '#e9e6f2', borderRadius: 12, padding: 3, marginBottom: 14 },
  viewSwitchButton: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  viewSwitchButtonActive: { backgroundColor: '#fff' },
  viewSwitchText: { fontSize: 12, fontWeight: '600', color: C.muted },
  viewSwitchTextActive: { color: C.ink },

  weekCard: { backgroundColor: '#fff', borderRadius: 16, padding: 10, borderWidth: 1, borderColor: C.line },
  weekHead: { flexDirection: 'row', marginBottom: 8 },
  weekTimeGutter: { width: 30 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '700', color: C.muted },
  weekDayToday: { color: C.purpleDeep },
  weekBody: { height: 330, flexDirection: 'row' },
  timeCol: { width: 30, position: 'relative' },
  timeLabel: { position: 'absolute', fontSize: 8, color: C.muted, left: 0 },
  dayCol: { flex: 1, position: 'relative', borderLeftWidth: 1, borderLeftColor: '#f3f0f8' },
  slot: { position: 'absolute', left: 2, right: 2, borderRadius: 7, padding: 4, overflow: 'hidden' },
  slotSubject: { fontSize: 9, fontWeight: '700' },
  slotRoom: { fontSize: 7, color: '#6b6377', marginTop: 1 },

  dayTabs: { gap: 6, paddingBottom: 4 },
  dayTab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#e9e6f2' },
  dayTabActive: { backgroundColor: C.ink },
  dayTabText: { fontSize: 12, fontWeight: '600', color: C.muted },
  dayTabTextActive: { color: '#fff' },
  dayCaption: { fontSize: 11, color: C.muted, marginTop: 10, marginBottom: 8 },
  dayLesson: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: C.line },
  daySwatch: { width: 8, alignSelf: 'stretch', borderRadius: 4 },
  dayLessonMain: { flex: 1 },
  dayLessonTime: { fontSize: 10, color: C.muted, fontWeight: '600' },
  dayLessonSubject: { fontSize: 14, fontWeight: '700', color: C.ink, marginTop: 2 },
  dayLessonMeta: { fontSize: 11, color: C.muted, marginTop: 2 },

  chipRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: '#e9e6f2' },
  chipActive: { backgroundColor: C.ink },
  chipText: { fontSize: 11, fontWeight: '600', color: C.muted },
  chipTextActive: { color: '#fff' },
  feedTools: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  feedCount: { fontSize: 11, color: C.muted },

  profileCard: { backgroundColor: '#241f3d', borderRadius: 18, padding: 16, marginBottom: 14 },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  profileAvatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: C.purpleSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  profileAvatarImage: { width: 54, height: 54, borderRadius: 27 },
  profileAvatarText: { fontSize: 17, fontWeight: '800', color: '#4f3fb8' },
  profileMain: { flex: 1 },
  profileName: { fontSize: 18, fontWeight: '800', color: '#fff' },
  profileYear: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  profileChips: { flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' },
  softPill: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  softPillText: { fontSize: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },

  emptyIdCard: { backgroundColor: '#fff', borderRadius: 16, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: C.line, marginBottom: 14 },
  emptyMark: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#f0edff', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  emptyMarkText: { fontSize: 13, fontWeight: '800', color: C.purpleDeep },

  statusCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line, marginBottom: 12 },
  statusCardRejected: { borderColor: '#f3cfc3' },
  statusTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  statusBadge: { backgroundColor: '#fff4dc', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusBadgeRejected: { backgroundColor: '#ffe8e3' },
  statusBadgeText: { fontSize: 10, fontWeight: '700', color: '#9c6824' },
  statusBadgeTextRejected: { color: '#b54a4a' },
  statusWhen: { fontSize: 10, color: C.muted },
  statusBody: { flexDirection: 'row', gap: 12, marginTop: 12 },
  statusPhoto: { width: 64, height: 80, borderRadius: 10, backgroundColor: '#f0edff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  statusPhotoImage: { width: 64, height: 80 },
  statusPhotoText: { fontSize: 18, fontWeight: '800', color: '#4f3fb8' },
  statusDetails: { flex: 1 },
  statusName: { fontSize: 14, fontWeight: '700', color: C.ink },
  statusYear: { fontSize: 11, color: C.muted, marginBottom: 6 },
  idLabel: { fontSize: 8, letterSpacing: 1, fontWeight: '700', color: C.muted, marginTop: 5 },
  idNumber: { fontSize: 13, fontWeight: '700', color: C.ink },
  statusNote: { fontSize: 11, color: C.muted, lineHeight: 17, marginTop: 12 },

  reviewDemo: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line, marginBottom: 14 },
  reviewDemoLabel: { fontSize: 10, letterSpacing: 1.2, fontWeight: '700', color: C.muted },
  reviewDemoText: { fontSize: 11, color: '#5d5870', lineHeight: 17, marginTop: 6 },

  idSheet: { backgroundColor: '#241f3d', borderRadius: 20, padding: 16, marginBottom: 14 },
  sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetBrand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sheetMark: { width: 20, height: 20, borderRadius: 6, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  sheetMarkText: { fontSize: 10, fontWeight: '800', color: '#14532d' },
  sheetBrandText: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: '#fff' },
  sheetKind: { fontSize: 8, letterSpacing: 1, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  sheetBody: { flexDirection: 'row', gap: 12, marginTop: 14 },
  sheetPhoto: { width: 72, height: 90, borderRadius: 10, backgroundColor: C.purpleSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  sheetPhotoImage: { width: 72, height: 90 },
  sheetPhotoText: { fontSize: 20, fontWeight: '800', color: '#4f3fb8' },
  sheetDetails: { flex: 1 },
  sheetName: { fontSize: 16, fontWeight: '800', color: '#fff' },
  sheetYear: { fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  sheetQr: { alignSelf: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 10, marginTop: 14 },
  sheetFoot: { fontSize: 10, color: 'rgba(255,255,255,0.55)', textAlign: 'center', marginTop: 12 },

  actionRow: { flexDirection: 'row', gap: 10 },
  actionButton: { flex: 1 },

  metaCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line, marginTop: 16, marginBottom: 6 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 },
  metaLabel: { fontSize: 11, color: C.muted },
  metaValue: { fontSize: 12, fontWeight: '600', color: C.ink, maxWidth: '65%' },

  yearRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  yearChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#e9e6f2' },
  yearChipActive: { backgroundColor: C.ink },
  yearChipText: { fontSize: 11, fontWeight: '600', color: C.muted },
  yearChipTextActive: { color: '#fff' },

  photoBox: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: C.line, marginBottom: 16 },
  photoPreview: { width: 66, height: 82, borderRadius: 10, overflow: 'hidden', backgroundColor: '#f0edff', alignItems: 'center', justifyContent: 'center' },
  photoPreviewEmpty: { borderWidth: 1, borderColor: C.line, borderStyle: 'dashed' },
  photoImage: { width: 66, height: 82 },
  photoPlaceholder: { fontSize: 9, letterSpacing: 1, fontWeight: '700', color: C.muted },
  photoCopy: { flex: 1 },
  photoTitle: { fontSize: 12, fontWeight: '700', color: C.ink },
  photoSub: { fontSize: 10, color: C.muted, marginTop: 2 },
  photoActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  photoButton: { backgroundColor: C.purpleSoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  photoButtonText: { fontSize: 10, fontWeight: '700', color: '#4f3fb8' },

  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 10 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  tabDot: { position: 'absolute', top: 4, right: '32%', width: 7, height: 7, borderRadius: 4, backgroundColor: '#e05b5b' },
});
