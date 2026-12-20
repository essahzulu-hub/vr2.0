import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const PHOTO_BUCKET = 'student-id-photos';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const STATUS_LABELS = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Needs changes',
};

function randomCode(length) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

function initials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase() || '?'
  );
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function applicationNo(id) {
  return `IDA-${String(id).slice(0, 8).toUpperCase()}`;
}

function Login({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) return setError('Enter your admin email and password.');
    setBusy(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', data.user.id)
        .maybeSingle();
      if (profileError) throw profileError;

      if (!profile || profile.role !== 'admin') {
        await supabase.auth.signOut();
        throw new Error('This account is not an admin account. Set the profile role to "admin" first.');
      }
      onDone(profile);
    } catch (loginError) {
      setError(loginError.message || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authPage">
      <form className="authCard" onSubmit={submit}>
        <div className="brand">
          <div className="brandMark">V</div>
          <div>
            <div className="brandName">Visualr Admin</div>
            <div className="brandTag">SCHOOL ADMIN</div>
          </div>
        </div>
        <h1>Sign in</h1>
        <p className="muted">Use an admin account from Supabase Authentication.</p>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@school.com"
            autoComplete="email"
            autoCapitalize="none"
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            autoComplete="current-password"
          />
        </label>
        {error ? <div className="errorBox">{error}</div> : null}
        <button className="primaryBtn" type="submit" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}

function ApplicationDetail({ app, onClose, onApprove, onReject, busy }) {
  const [rejecting, setRejecting] = useState(false);
  const [corrections, setCorrections] = useState(app.corrections || '');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setRejecting(false);
    setCorrections(app.corrections || '');
    setLocalError('');
  }, [app.id, app.corrections]);

  function submitReject() {
    const text = corrections.trim();
    if (!text) return setLocalError('Tell the student what to correct.');
    setLocalError('');
    onReject(app, text);
  }

  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="drawer">
        <div className="drawerHead">
          <div>
            <div className="eyebrow">{applicationNo(app.id)}</div>
            <h2>{app.full_name}</h2>
          </div>
          <button className="iconBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={`statusPill ${app.status}`}>{STATUS_LABELS[app.status] || app.status}</div>

        <div className="photoWrap">
          {app.photoUrl ? (
            <img src={app.photoUrl} alt={`Photo of ${app.full_name}`} />
          ) : (
            <div className="photoFallback">{initials(app.full_name)}</div>
          )}
        </div>

        <dl className="facts">
          <div>
            <dt>Full name</dt>
            <dd>{app.full_name}</dd>
          </div>
          <div>
            <dt>Student number</dt>
            <dd>{app.student_number || '—'}</dd>
          </div>
          <div>
            <dt>Year of study</dt>
            <dd>{app.year_of_study || '—'}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{formatDate(app.submitted_at)}</dd>
          </div>
          <div>
            <dt>Reviewed</dt>
            <dd>{formatDate(app.reviewed_at)}</dd>
          </div>
          {app.qr_value ? (
            <div>
              <dt>QR code value</dt>
              <dd className="mono">{app.qr_value}</dd>
            </div>
          ) : null}
        </dl>

        {app.corrections && !rejecting ? (
          <div className="correctionBox">
            <strong>Correction sent to student</strong>
            <p>{app.corrections}</p>
          </div>
        ) : null}

        {localError ? <div className="errorBox">{localError}</div> : null}

        {rejecting ? (
          <div className="rejectBox">
            <label className="field">
              <span>What must the student correct?</span>
              <textarea
                rows={4}
                value={corrections}
                onChange={(event) => setCorrections(event.target.value)}
                placeholder="For example: The student number does not match our record."
              />
            </label>
            <div className="row">
              <button className="dangerBtn" disabled={busy} onClick={submitReject}>
                {busy ? 'Sending...' : 'Send back for changes'}
              </button>
              <button className="ghostBtn" disabled={busy} onClick={() => setRejecting(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="row">
            {app.status !== 'approved' ? (
              <button className="primaryBtn" disabled={busy} onClick={() => onApprove(app)}>
                {busy ? 'Saving...' : 'Approve application'}
              </button>
            ) : null}
            <button className="ghostBtn" disabled={busy} onClick={() => setRejecting(true)}>
              {app.status === 'approved' ? 'Request changes' : 'Reject'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Dashboard({ profile, onSignOut }) {
  const [activeTab, setActiveTab] = useState('ids');

  // ID review state
  const [rows, setRows] = useState([]);
  const [loadingIds, setLoadingIds] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);

  // Students state
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);

  // Timetable state
  const [timetable, setTimetable] = useState([]);
  const [loadingTimetable, setLoadingTimetable] = useState(true);
  const [lessonBusy, setLessonBusy] = useState(false);
  const [newLesson, setNewLesson] = useState({
    day: 'Mon',
    time: '08:00',
    end: '08:45',
    subject: '',
    teacher: '',
    room: '',
  });

  const loadApplications = useCallback(async () => {
    setError('');
    const { data, error: loadError } = await supabase
      .from('id_applications')
      .select('*')
      .order('submitted_at', { ascending: false });
    if (loadError) {
      setError(loadError.message || 'Could not load applications.');
      setLoadingIds(false);
      return;
    }

    const withPhotos = await Promise.all(
      (data || []).map(async (row) => {
        let photoUrl = '';
        if (row.photo_path) {
          const { data: signed, error: photoError } = await supabase.storage
            .from(PHOTO_BUCKET)
            .createSignedUrl(row.photo_path, 60 * 60);
          if (!photoError) photoUrl = signed?.signedUrl || '';
        }
        return { ...row, photoUrl };
      }),
    );
    setRows(withPhotos);
    setLoadingIds(false);
  }, []);

  const loadStudents = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('role', 'student')
      .order('full_name');
    if (loadError) {
      setError(loadError.message || 'Could not load students.');
    } else {
      setStudents(data || []);
    }
    setLoadingStudents(false);
  }, []);

  const loadTimetable = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('timetable')
      .select('*')
      .order('day')
      .order('time');
    if (loadError) {
      setError(loadError.message || 'Could not load the timetable.');
    } else {
      setTimetable(data || []);
    }
    setLoadingTimetable(false);
  }, []);

  useEffect(() => {
    loadApplications();
    loadStudents();
    loadTimetable();
    const channel = supabase
      .channel('admin-id-applications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'id_applications' }, () => {
        loadApplications();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadApplications, loadStudents, loadTimetable]);

  const latest = useMemo(() => {
    const seen = new Set();
    return rows.filter((row) => {
      if (seen.has(row.user_id)) return false;
      seen.add(row.user_id);
      return true;
    });
  }, [rows]);

  const counts = useMemo(() => {
    const out = { all: latest.length, pending: 0, approved: 0, rejected: 0 };
    for (const row of latest) {
      if (out[row.status] !== undefined) out[row.status] += 1;
    }
    return out;
  }, [latest]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return latest.filter((row) => {
      if (filter !== 'all' && row.status !== filter) return false;
      if (!q) return true;
      return [row.full_name, row.student_number, applicationNo(row.id)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [latest, filter, query]);

  const selected = selectedId ? latest.find((row) => row.id === selectedId) || null : null;

  async function handleApprove(app) {
    setBusy(true);
    setError('');
    try {
      const { data, error: updateError } = await supabase
        .from('id_applications')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          corrections: null,
          qr_value: `VC-${randomCode(10)}`,
        })
        .eq('id', app.id)
        .select('*')
        .single();
      if (updateError) throw updateError;
      setRows((current) => current.map((row) => (row.id === app.id ? { ...row, ...data, photoUrl: row.photoUrl } : row)));
    } catch (approveError) {
      setError(approveError.message || 'Could not approve this application.');
    } finally {
      setBusy(false);
    }
  }

  async function handleReject(app, corrections) {
    setBusy(true);
    setError('');
    try {
      const { data, error: updateError } = await supabase
        .from('id_applications')
        .update({
          status: 'rejected',
          reviewed_at: new Date().toISOString(),
          corrections,
          qr_value: null,
        })
        .eq('id', app.id)
        .select('*')
        .single();
      if (updateError) throw updateError;
      setRows((current) => current.map((row) => (row.id === app.id ? { ...row, ...data, photoUrl: row.photoUrl } : row)));
    } catch (rejectError) {
      setError(rejectError.message || 'Could not send changes back to the student.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddLesson(event) {
    event.preventDefault();
    if (!newLesson.subject.trim()) {
      setError('Enter a subject for the lesson.');
      return;
    }
    setLessonBusy(true);
    setError('');
    try {
      const { error: insertError } = await supabase.from('timetable').insert({
        day: newLesson.day,
        time: newLesson.time,
        end_time: newLesson.end,
        subject: newLesson.subject.trim(),
        teacher: newLesson.teacher.trim() || null,
        room: newLesson.room.trim() || null,
      });
      if (insertError) throw insertError;
      setNewLesson({ day: newLesson.day, time: newLesson.time, end: newLesson.end, subject: '', teacher: '', room: '' });
      await loadTimetable();
    } catch (addError) {
      setError(addError.message || 'Could not add the lesson.');
    } finally {
      setLessonBusy(false);
    }
  }

  async function handleDeleteLesson(id) {
    setLessonBusy(true);
    setError('');
    try {
      const { error: deleteError } = await supabase.from('timetable').delete().eq('id', id);
      if (deleteError) throw deleteError;
      await loadTimetable();
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete the lesson.');
    } finally {
      setLessonBusy(false);
    }
  }

  const lessonsByDay = useMemo(() => {
    const grouped = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [] };
    for (const row of timetable) {
      if (grouped[row.day]) grouped[row.day].push(row);
    }
    for (const day of DAYS) {
      grouped[day].sort((a, b) => a.time.localeCompare(b.time));
    }
    return grouped;
  }, [timetable]);

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <div className="brandMark">V</div>
          <div>
            <div className="brandName">Visualr Admin</div>
            <div className="brandTag">SCHOOL ADMIN</div>
          </div>
        </div>
        <div className="topActions">
          <span className="who">{profile.full_name || 'Admin'}</span>
          <button className="ghostBtn small" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <main className="content">
        <div className="tabs">
          <button className={`tab ${activeTab === 'ids' ? 'active' : ''}`} onClick={() => setActiveTab('ids')}>
            ID review
          </button>
          <button className={`tab ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}>
            Students
          </button>
          <button className={`tab ${activeTab === 'timetable' ? 'active' : ''}`} onClick={() => setActiveTab('timetable')}>
            Timetable
          </button>
        </div>

        {error ? (
          <div className="errorBox">
            {error}
            <div className="hint">If this is a database error, run admin/supabase/fix-application-review-constraint.sql in Supabase.</div>
          </div>
        ) : null}

        {activeTab === 'ids' ? (
          <>
            <div className="stats">
              <button className={`stat ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                <span>All students</span>
                <strong>{counts.all}</strong>
              </button>
              <button className={`stat ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
                <span>Pending review</span>
                <strong>{counts.pending}</strong>
              </button>
              <button className={`stat ${filter === 'approved' ? 'active' : ''}`} onClick={() => setFilter('approved')}>
                <span>Approved</span>
                <strong>{counts.approved}</strong>
              </button>
              <button className={`stat ${filter === 'rejected' ? 'active' : ''}`} onClick={() => setFilter('rejected')}>
                <span>Needs changes</span>
                <strong>{counts.rejected}</strong>
              </button>
            </div>

            <div className="toolbar">
              <input
                className="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, student number or application"
              />
              <button className="ghostBtn" onClick={loadApplications}>
                Refresh
              </button>
            </div>

            {loadingIds ? (
              <div className="empty">Loading applications...</div>
            ) : visible.length === 0 ? (
              <div className="empty">{latest.length === 0 ? 'No ID applications yet.' : 'No applications match this view.'}</div>
            ) : (
              <div className="tableWrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Student number</th>
                      <th>Year</th>
                      <th>Submitted</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((app) => (
                      <tr key={app.id} onClick={() => setSelectedId(app.id)}>
                        <td>
                          <div className="studentCell">
                            <div className="thumb">
                              {app.photoUrl ? <img src={app.photoUrl} alt="" /> : initials(app.full_name)}
                            </div>
                            <div>
                              <div className="name">{app.full_name}</div>
                              <div className="sub">{applicationNo(app.id)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="mono">{app.student_number || '—'}</td>
                        <td>{app.year_of_study || '—'}</td>
                        <td>{formatDate(app.submitted_at)}</td>
                        <td>
                          <span className={`statusPill ${app.status}`}>{STATUS_LABELS[app.status] || app.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}

        {activeTab === 'students' ? (
          loadingStudents ? (
            <div className="empty">Loading students...</div>
          ) : students.length === 0 ? (
            <div className="empty">No student accounts yet.</div>
          ) : (
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Account ID</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="studentCell">
                          <div className="thumb">{initials(student.full_name)}</div>
                          <div className="name">{student.full_name || 'Unnamed student'}</div>
                        </div>
                      </td>
                      <td className="mono">{student.id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}

        {activeTab === 'timetable' ? (
          <>
            <form className="lessonForm" onSubmit={handleAddLesson}>
              <select
                value={newLesson.day}
                onChange={(event) => setNewLesson({ ...newLesson, day: event.target.value })}
              >
                {DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={newLesson.time}
                onChange={(event) => setNewLesson({ ...newLesson, time: event.target.value })}
              />
              <input
                type="time"
                value={newLesson.end}
                onChange={(event) => setNewLesson({ ...newLesson, end: event.target.value })}
              />
              <input
                placeholder="Subject"
                value={newLesson.subject}
                onChange={(event) => setNewLesson({ ...newLesson, subject: event.target.value })}
              />
              <input
                placeholder="Teacher"
                value={newLesson.teacher}
                onChange={(event) => setNewLesson({ ...newLesson, teacher: event.target.value })}
              />
              <input
                placeholder="Room"
                value={newLesson.room}
                onChange={(event) => setNewLesson({ ...newLesson, room: event.target.value })}
              />
              <button className="primaryBtn" type="submit" disabled={lessonBusy}>
                {lessonBusy ? 'Saving...' : 'Add lesson'}
              </button>
            </form>

            {loadingTimetable ? (
              <div className="empty">Loading timetable...</div>
            ) : timetable.length === 0 ? (
              <div className="empty">No lessons yet. Add one above.</div>
            ) : (
              DAYS.map((day) => (
                <div className="dayBlock" key={day}>
                  <h3>{day}</h3>
                  {lessonsByDay[day].length === 0 ? (
                    <p className="muted">No lessons.</p>
                  ) : (
                    <div className="tableWrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Subject</th>
                            <th>Teacher</th>
                            <th>Room</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {lessonsByDay[day].map((lesson) => (
                            <tr key={lesson.id}>
                              <td className="mono">
                                {lesson.time} – {lesson.end_time}
                              </td>
                              <td>{lesson.subject}</td>
                              <td>{lesson.teacher || '—'}</td>
                              <td>{lesson.room || '—'}</td>
                              <td>
                                <button
                                  className="ghostBtn small"
                                  disabled={lessonBusy}
                                  onClick={() => handleDeleteLesson(lesson.id)}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        ) : null}
      </main>

      {selected ? (
        <ApplicationDetail
          app={selected}
          busy={busy}
          onClose={() => setSelectedId(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      ) : null}
    </div>
  );
}

export default function App() {
  const [checking, setChecking] = useState(true);
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return undefined;
    }
    let active = true;

    async function check(session) {
      if (!session?.user) {
        if (active) {
          setProfile(null);
          setChecking(false);
        }
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', session.user.id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setAuthError(error.message || 'Could not check your admin profile.');
        setProfile(null);
      } else if (!data || data.role !== 'admin') {
        await supabase.auth.signOut();
        setAuthError('This account is not an admin account. Set the profile role to "admin" first.');
        setProfile(null);
      } else {
        setAuthError('');
        setProfile(data);
      }
      setChecking(false);
    }

    supabase.auth.getSession().then(({ data }) => check(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setProfile(null);
      } else if (session) {
        setTimeout(() => check(session), 0);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
  }

  if (!supabase) {
    return (
      <div className="authPage">
        <div className="authCard">
          <div className="brand">
            <div className="brandMark">V</div>
            <div className="brandName">Visualr Admin</div>
          </div>
          <h1>Setup needed</h1>
          <p className="muted">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> locally,
            or to the Vercel project environment variables, then rebuild.
          </p>
        </div>
      </div>
    );
  }

  if (checking) {
    return <div className="authPage muted">Checking session...</div>;
  }

  if (!profile) {
    return (
      <>
        {authError ? <div className="topError">{authError}</div> : null}
        <Login onDone={(nextProfile) => { setAuthError(''); setProfile(nextProfile); }} />
      </>
    );
  }

  return <Dashboard profile={profile} onSignOut={signOut} />;
}
