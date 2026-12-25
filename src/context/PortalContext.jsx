import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  initialEvents,
  initialNotifications,
  initialActivityLog,
  initialLeavesData,
  assignmentsData
} from '../data/mockData';
import { hodAnnouncementsInitial } from '../data/hodMockData';
import { formatAudienceLabel, sortYears, resolveAudience } from '../utils/audience';
import { supabase } from '../lib/supabase';
import {
  mapAnnouncementFromDb,
  mapAnnouncementToDb,
  mapEventFromDb,
  mapEventToDb,
  mapNotificationFromDb,
  mapNotificationToDb,
  mapLeaveFromDb,
  mapLeaveToDb,
  mapAssignmentFromDb,
  mapAssignmentToDb,
  mapActivityFromDb,
  mapActivityToDb
} from '../lib/supabaseMappers';

const PortalContext = createContext();

function upsertById(list, item) {
  const exists = list.some((row) => row.id === item.id);
  if (exists) {
    return list.map((row) => (row.id === item.id ? item : row));
  }
  return [item, ...list];
}

export function PortalProvider({ children }) {
  const [events, setEvents] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_events');
      if (stored) {
        const parsed = JSON.parse(stored);
        const hasPending = parsed.some((e) => e.id === 'evt-pending-01');
        if (!hasPending) {
          const pendingItems = initialEvents.filter((e) => e.id.startsWith('evt-pending'));
          return [...parsed, ...pendingItems];
        }
        return parsed;
      }
    } catch (e) {
      console.error('Failed reading events from localStorage', e);
    }
    return initialEvents;
  });

  const [announcements, setAnnouncements] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_announcements');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const migrated = localStorage.getItem('klu_announcements_year_v1');
          if (!migrated) {
            localStorage.setItem('klu_announcements_year_v1', '1');
            const existingIds = new Set(parsed.map((a) => a.id));
            const missingYearSamples = hodAnnouncementsInitial.filter(
              (a) => a.id.startsWith('ann-yr-') && !existingIds.has(a.id)
            );
            return missingYearSamples.length > 0 ? [...parsed, ...missingYearSamples] : parsed;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed reading announcements from localStorage', e);
    }
    localStorage.setItem('klu_announcements_year_v1', '1');
    return hodAnnouncementsInitial;
  });

  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_notifications');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error('Failed reading notifications from localStorage', e);
    }
    return initialNotifications;
  });

  const [activityLog, setActivityLog] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_activity_log');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error('Failed reading activity log from localStorage', e);
    }
    return initialActivityLog;
  });

  const [leaves, setLeaves] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_leaves');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error('Failed reading leaves from localStorage', e);
    }
    return initialLeavesData;
  });

  const [assignments, setAssignments] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_assignments');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error('Failed reading assignments from localStorage', e);
    }
    return assignmentsData;
  });

  const [supabaseStatus, setSupabaseStatus] = useState(supabase ? 'connecting' : 'offline');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventModal, setSelectedEventModal] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Persist local cache for instant load & offline resilience
  useEffect(() => {
    localStorage.setItem('klu_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('klu_announcements', JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    localStorage.setItem('klu_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('klu_activity_log', JSON.stringify(activityLog));
  }, [activityLog]);

  useEffect(() => {
    localStorage.setItem('klu_leaves', JSON.stringify(leaves));
  }, [leaves]);

  useEffect(() => {
    localStorage.setItem('klu_assignments', JSON.stringify(assignments));
  }, [assignments]);

  // Safe async helper to persist mutations to Supabase without blocking optimistic UI
  const runDbWrite = useCallback(async (label, promise) => {
    if (!supabase) return;
    try {
      const { error } = await promise;
      if (error) {
        console.warn(`Supabase ${label} failed:`, error.message);
      }
    } catch (err) {
      console.warn(`Supabase ${label} exception:`, err);
    }
  }, []);

  // Hydrate all shared portal tables from Supabase + subscribe to Realtime changes
  useEffect(() => {
    if (!supabase) {
      setSupabaseStatus('offline');
      return;
    }

    let cancelled = false;

    const loadAllFromSupabase = async () => {
      try {
        const [annRes, evtRes, notifRes, leaveRes, asgnRes, actRes] = await Promise.all([
          supabase.from('announcements').select('*').order('created_at', { ascending: false }),
          supabase.from('events').select('*').order('created_at', { ascending: false }),
          supabase.from('notifications').select('*').order('created_at', { ascending: false }),
          supabase.from('leaves').select('*').order('created_at', { ascending: false }),
          supabase.from('assignments').select('*').order('created_at', { ascending: false }),
          supabase.from('activity_logs').select('*').order('created_at', { ascending: false })
        ]);

        if (cancelled) return;

        const hasAnyError =
          annRes.error || evtRes.error || notifRes.error || leaveRes.error || asgnRes.error || actRes.error;

        if (!annRes.error && annRes.data) setAnnouncements(annRes.data.map(mapAnnouncementFromDb));
        if (!evtRes.error && evtRes.data) setEvents(evtRes.data.map(mapEventFromDb));
        if (!notifRes.error && notifRes.data) setNotifications(notifRes.data.map(mapNotificationFromDb));
        if (!leaveRes.error && leaveRes.data) setLeaves(leaveRes.data.map(mapLeaveFromDb));
        if (!asgnRes.error && asgnRes.data) setAssignments(asgnRes.data.map(mapAssignmentFromDb));
        if (!actRes.error && actRes.data) setActivityLog(actRes.data.map(mapActivityFromDb));

        setSupabaseStatus(hasAnyError ? 'degraded' : 'connected');
      } catch (err) {
        if (!cancelled) {
          console.warn('Supabase initial sync failed, using cached state:', err);
          setSupabaseStatus('offline');
        }
      }
    };

    loadAllFromSupabase();

    // Cross-device Realtime channel
    const channel = supabase
      .channel('klu-campus-portal-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setAnnouncements((prev) => prev.filter((a) => a.id !== payload.old?.id));
        } else if (payload.new) {
          const item = mapAnnouncementFromDb(payload.new);
          setAnnouncements((prev) => upsertById(prev, item));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setEvents((prev) => prev.filter((e) => e.id !== payload.old?.id));
        } else if (payload.new) {
          const item = mapEventFromDb(payload.new);
          setEvents((prev) => upsertById(prev, item));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setNotifications((prev) => prev.filter((n) => n.id !== payload.old?.id));
        } else if (payload.new) {
          const item = mapNotificationFromDb(payload.new);
          setNotifications((prev) => upsertById(prev, item));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leaves' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setLeaves((prev) => prev.filter((l) => l.id !== payload.old?.id));
        } else if (payload.new) {
          const item = mapLeaveFromDb(payload.new);
          setLeaves((prev) => upsertById(prev, item));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setAssignments((prev) => prev.filter((a) => a.id !== payload.old?.id));
        } else if (payload.new) {
          const item = mapAssignmentFromDb(payload.new);
          setAssignments((prev) => upsertById(prev, item));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setActivityLog((prev) => prev.filter((a) => a.id !== payload.old?.id));
        } else if (payload.new) {
          const item = mapActivityFromDb(payload.new);
          setActivityLog((prev) => upsertById(prev, item));
        }
      })
      .subscribe((status) => {
        if (!cancelled && status === 'SUBSCRIBED') {
          setSupabaseStatus('connected');
        }
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const addCustomActivity = (action, details, category = 'General', icon = 'Activity') => {
    const newActivity = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action,
      details,
      timestamp: 'Just now',
      category,
      icon
    };
    setActivityLog((prev) => [newActivity, ...prev]);
    if (supabase) {
      runDbWrite('insert activity', supabase.from('activity_logs').insert(mapActivityToDb(newActivity)));
    }
  };

  const pushNotification = (notif) => {
    const enriched = {
      audience: 'All Students',
      audienceType: 'students',
      targetYears: [],
      ...notif,
      message: notif.message || notif.description || '',
      description: notif.description || notif.message || ''
    };
    setNotifications((prev) => [enriched, ...prev]);
    if (supabase) {
      runDbWrite('insert notification', supabase.from('notifications').insert(mapNotificationToDb(enriched)));
    }
  };

  const toggleEventRegistration = (eventId) => {
    const targetEvent = events.find((e) => e.id === eventId);
    if (!targetEvent) return;

    const willBeRegistered = !targetEvent.registered;
    const registeredAt = willBeRegistered ? new Date().toISOString().replace('T', ' ').slice(0, 16) : null;

    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, registered: willBeRegistered, registeredAt } : e))
    );

    setSelectedEventModal((prev) =>
      prev && prev.id === eventId ? { ...prev, registered: willBeRegistered, registeredAt } : prev
    );

    if (supabase) {
      runDbWrite(
        'toggle event registration',
        supabase
          .from('events')
          .update({ registered: willBeRegistered, registered_at: registeredAt })
          .eq('id', eventId)
      );
    }

    addCustomActivity(
      willBeRegistered ? 'Event Registration' : 'Registration Cancelled',
      willBeRegistered
        ? `Registered for ${targetEvent.name}`
        : `Cancelled registration for ${targetEvent.name}`,
      'Events',
      willBeRegistered ? 'CalendarCheck' : 'CalendarX'
    );

    if (willBeRegistered) {
      showToast(`Registration Successful! You have registered for ${targetEvent.name}.`, 'success');
    } else {
      showToast(`Registration cancelled for ${targetEvent.name}.`, 'info');
    }
  };

  const markNotificationAsRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (supabase) {
      runDbWrite('mark notification read', supabase.from('notifications').update({ read: true }).eq('id', id));
    }
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (supabase) {
      runDbWrite(
        'mark all notifications read',
        supabase.from('notifications').update({ read: true }).eq('read', false)
      );
    }
    showToast('All notifications marked as read', 'info');
  };

  // -------------------------------------------------------------
  // LEAVE ACTIONS (Cross-Portal: Student <-> Faculty)
  // -------------------------------------------------------------
  const applyLeave = (data) => {
    const newLeave = {
      id: `lv-${Date.now()}`,
      student: data.studentName || 'Arun Kumar M',
      reg: data.regNo || '99240040191',
      batch: data.batch || '24S02',
      dept: 'CSE',
      type: data.leaveType,
      from: data.fromDate,
      to: data.toDate,
      days: data.days || 1,
      reason: data.reason,
      parentPhone: data.parentPhone || '',
      status: 'Pending',
      applied: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      remark: '',
      approvedBy: null
    };

    setLeaves((prev) => [newLeave, ...prev]);
    if (supabase) {
      runDbWrite('insert leave', supabase.from('leaves').insert(mapLeaveToDb(newLeave)));
    }

    pushNotification({
      id: `notif-${Date.now()}`,
      title: 'Leave Application Submitted',
      message: `Your leave request for ${data.leaveType} (${data.fromDate} to ${data.toDate}) has been submitted to your Class Advisor for approval.`,
      category: 'Academic',
      date: 'Just now',
      read: false
    });

    addCustomActivity(
      'Leave Application Submitted',
      `Applied for ${data.leaveType} (${data.fromDate} to ${data.toDate}) - Pending Advisor Approval`,
      'Academic',
      'CalendarOff'
    );

    showToast('Leave request submitted successfully! Synced with Faculty Portal.', 'success');
    return newLeave;
  };

  const updateLeaveStatus = (leaveId, newStatus, facultyRemark, facultyName = 'Dr. K. Senthil Nathan') => {
    const remark = facultyRemark || (newStatus === 'Approved' ? 'Approved by Class Advisor.' : 'Rejected.');
    let affectedLeave = null;

    setLeaves((prev) =>
      prev.map((l) => {
        if (l.id === leaveId) {
          affectedLeave = { ...l, status: newStatus, remark, approvedBy: facultyName };
          return affectedLeave;
        }
        return l;
      })
    );

    if (supabase) {
      runDbWrite(
        'update leave status',
        supabase
          .from('leaves')
          .update({ status: newStatus, remark, approved_by: facultyName })
          .eq('id', leaveId)
      );
    }

    if (affectedLeave) {
      const notifTitle = newStatus === 'Approved' ? 'Leave Application Approved' : 'Leave Application Rejected';
      const notifMsg = `${facultyName} has ${newStatus.toLowerCase()} your ${affectedLeave.type} (${affectedLeave.from} to ${affectedLeave.to}). Remarks: ${facultyRemark || 'None'}`;

      pushNotification({
        id: `notif-${Date.now()}`,
        title: notifTitle,
        message: notifMsg,
        category: 'Important',
        date: 'Just now',
        read: false
      });

      addCustomActivity(
        `Leave Request ${newStatus}`,
        `${affectedLeave.type} was ${newStatus.toLowerCase()} by ${facultyName}`,
        'Academic',
        newStatus === 'Approved' ? 'CheckCircle2' : 'XCircle'
      );
    }

    showToast(`Leave application marked as ${newStatus}! Student notified.`, 'success');
  };

  // -------------------------------------------------------------
  // ASSIGNMENT ACTIONS (Cross-Portal: Faculty Post <-> Student Submit)
  // -------------------------------------------------------------
  const createAssignment = (data) => {
    const formattedDue = data.dueDate
      ? new Date(data.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : 'Nov 15, 2026';

    const newAsgn = {
      id: `asgn-${Date.now()}`,
      title: data.title,
      subject: data.subject || 'Deep Learning',
      subjectCode: data.subjectCode || '3-CSE-DL',
      faculty: data.faculty || 'Dr. K. Senthil Nathan',
      batch: data.batch || '24S02',
      type: data.type || 'Coding Assignment',
      description: data.description,
      dueDate: formattedDue,
      postedDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      maxMarks: Number(data.maxMarks) || 25,
      status: 'Pending',
      priority: data.priority || 'high',
      attachments: data.attachments && data.attachments.length > 0 ? data.attachments : ['Assignment_Guidelines.pdf'],
      submissionsCount: 0,
      totalStudents: data.batch === 'All Batches' ? 88 : data.batch === '24S02' ? 30 : data.batch === '24S04' ? 28 : 25,
      instructions: data.instructions || 'Submit code & report before deadline.'
    };

    setAssignments((prev) => [newAsgn, ...prev]);
    if (supabase) {
      runDbWrite('insert assignment', supabase.from('assignments').insert(mapAssignmentToDb(newAsgn)));
    }

    pushNotification({
      id: `notif-${Date.now()}`,
      title: `New Assignment: ${data.title}`,
      message: `${newAsgn.faculty} posted a new ${newAsgn.type} for ${newAsgn.subject} (Batch ${newAsgn.batch}). Due date: ${newAsgn.dueDate}.`,
      category: 'Assignments',
      date: 'Just now',
      read: false
    });

    addCustomActivity(
      'New Assignment Posted',
      `${newAsgn.title} posted by ${newAsgn.faculty} for ${newAsgn.subject}`,
      'Academic',
      'FileText'
    );

    showToast(`Assignment "${data.title}" posted! Visible to all students.`, 'success');
    return newAsgn;
  };

  const submitAssignment = (assignmentId, submissionDetails = {}) => {
    let submittedAsgn = null;
    const nowStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const fileName = submissionDetails.fileName || 'ArunKumar_99240040191_Assignment.pdf';

    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id === assignmentId) {
          submittedAsgn = {
            ...a,
            status: 'Submitted',
            submittedDate: nowStr,
            submittedFile: fileName,
            submissionsCount: (a.submissionsCount || 0) + 1
          };
          return submittedAsgn;
        }
        return a;
      })
    );

    if (submittedAsgn) {
      if (supabase) {
        runDbWrite(
          'submit assignment',
          supabase
            .from('assignments')
            .update({
              status: 'Submitted',
              submitted_date: nowStr,
              submitted_file: fileName,
              submissions_count: submittedAsgn.submissionsCount
            })
            .eq('id', assignmentId)
        );
      }

      pushNotification({
        id: `notif-${Date.now()}`,
        title: `Assignment Submitted: ${submittedAsgn.title}`,
        message: `Successfully submitted "${submittedAsgn.title}" on ${nowStr} (${fileName}). Faculty will evaluate soon.`,
        category: 'Assignments',
        date: 'Just now',
        read: false
      });

      addCustomActivity(
        'Assignment Submitted',
        `Submitted "${submittedAsgn.title}" (${fileName}) for ${submittedAsgn.subject}`,
        'Academic',
        'CheckCircle2'
      );

      showToast(`Assignment "${submittedAsgn.title}" submitted successfully! Synced with Faculty Portal.`, 'success');
    }
  };

  const deleteAssignment = (assignmentId) => {
    setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    if (supabase) {
      runDbWrite('delete assignment', supabase.from('assignments').delete().eq('id', assignmentId));
    }
    showToast('Assignment removed.', 'info');
  };

  // -------------------------------------------------------------
  // HOD EVENT APPROVALS & BROADCASTS (Cross-Portal: HOD <-> Student)
  // -------------------------------------------------------------
  const approveEvent = (eventId) => {
    const approvedAt = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const approvedBy = 'Dr. P. Deepalakshmi (HOD, CSE)';
    let targetName = '';

    setEvents((prev) =>
      prev.map((e) => {
        if (e.id === eventId) {
          targetName = e.name;
          return {
            ...e,
            approved: true,
            approvalStatus: 'Approved',
            status: 'Upcoming',
            approvedBy,
            approvedAt
          };
        }
        return e;
      })
    );

    if (supabase) {
      runDbWrite(
        'approve event',
        supabase
          .from('events')
          .update({
            approved: true,
            approval_status: 'Approved',
            status: 'Upcoming',
            approved_by: approvedBy,
            approved_at: approvedAt
          })
          .eq('id', eventId)
      );
    }

    pushNotification({
      id: `notif-${Date.now()}`,
      title: `🎉 Event Approved: ${targetName || 'Department Event'}`,
      message: `HOD Dr. P. Deepalakshmi has officially approved the event "${targetName}". It is now open for registration in the Student Portal!`,
      category: 'Events',
      date: 'Just now',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      priority: 'high',
      source: 'HOD'
    });

    addCustomActivity(
      'Event Approved by HOD',
      `"${targetName}" approved and live for student registrations`,
      'Events',
      'CalendarCheck'
    );

    showToast(`Event "${targetName}" approved! Now visible in Student Portal.`, 'success');
  };

  const rejectEvent = (eventId) => {
    let targetName = '';
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id === eventId) {
          targetName = e.name;
          return { ...e, approved: false, approvalStatus: 'Rejected' };
        }
        return e;
      })
    );
    if (supabase) {
      runDbWrite(
        'reject event',
        supabase.from('events').update({ approved: false, approval_status: 'Rejected' }).eq('id', eventId)
      );
    }
    showToast(`Event "${targetName}" rejected.`, 'info');
  };

  const createHodEvent = (data) => {
    const newEvt = {
      id: `evt-${Date.now()}`,
      name: data.name,
      category: data.category || 'Technical',
      status: 'Upcoming',
      date: data.date || 'Nov 18, 2026',
      time: data.time || '09:30 AM - 04:30 PM',
      venue: data.venue || 'CSE Seminar Hall, Block 3',
      organizer: data.organizer || 'Department of Computer Science & Engineering',
      deadline: data.deadline || 'Nov 14, 2026',
      shortDescription: data.shortDescription || data.description || 'Department event organized by CSE.',
      description: data.description || 'Special academic and technical event organized by the Department of Computer Science & Engineering.',
      rules: data.rules && data.rules.length > 0 ? data.rules : [
        'Open to all B.Tech / M.Tech students.',
        'Valid university student ID is mandatory.',
        'Certificate of participation will be provided.'
      ],
      posterGradient: data.posterGradient || 'from-indigo-600 via-purple-700 to-blue-900',
      posterEmoji: data.posterEmoji || '🚀',
      registered: false,
      registeredAt: null,
      approved: data.approved !== undefined ? data.approved : true,
      approvalStatus: data.approved === false ? 'Pending Approval' : 'Approved',
      approvedBy: 'Dr. P. Deepalakshmi (HOD, CSE)',
      approvedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    };

    setEvents((prev) => [newEvt, ...prev]);
    if (supabase) {
      runDbWrite('insert hod event', supabase.from('events').insert(mapEventToDb(newEvt)));
    }

    if (newEvt.approved) {
      pushNotification({
        id: `notif-${Date.now()}`,
        title: `🎉 New Event Published: ${newEvt.name}`,
        category: 'Events',
        message: `HOD has sanctioned "${newEvt.name}" (${newEvt.date} at ${newEvt.venue}). Open for registrations!`,
        date: 'Just now',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        priority: 'high',
        source: 'HOD'
      });

      addCustomActivity(
        'New Department Event Live',
        `"${newEvt.name}" published by HOD`,
        'Events',
        'Calendar'
      );

      showToast(`Event "${newEvt.name}" created & published to Student Portal!`, 'success');
    } else {
      showToast(`Event proposal saved as Pending Approval.`, 'info');
    }

    return newEvt;
  };

  // -------------------------------------------------------------
  // HOD ANNOUNCEMENTS (Targeted by Role & Student Year)
  // -------------------------------------------------------------
  const sendHodAnnouncement = (data) => {
    const formattedDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const resolved = data.audienceType
      ? {
          audienceType: data.audienceType,
          targetYears: data.audienceType === 'students' ? sortYears(data.targetYears || []) : []
        }
      : resolveAudience({ audience: data.audience });

    const audienceLabel = formatAudienceLabel(resolved.audienceType, resolved.targetYears);

    const newAnn = {
      id: `ann-${Date.now()}`,
      title: data.title,
      content: data.content || data.message,
      message: data.content || data.message,
      category: data.category || 'Department',
      priority: data.priority || 'High',
      date: formattedDate,
      time: formattedTime,
      author: 'Dr. P. Deepalakshmi',
      designation: 'Professor & Head of Department, CSE',
      audience: audienceLabel,
      target: audienceLabel,
      audienceType: resolved.audienceType,
      targetYears: resolved.targetYears,
      status: 'Published'
    };

    setAnnouncements((prev) => [newAnn, ...prev]);
    if (supabase) {
      runDbWrite('insert announcement', supabase.from('announcements').insert(mapAnnouncementToDb(newAnn)));
    }

    if (resolved.audienceType === 'all' || resolved.audienceType === 'students') {
      pushNotification({
        id: `notif-${Date.now()}`,
        title: `📢 [HOD Circular] ${newAnn.title}`,
        category: 'Department',
        message: newAnn.content,
        date: 'Just now',
        time: formattedTime,
        read: false,
        priority: (newAnn.priority || 'high').toLowerCase(),
        source: 'HOD',
        author: newAnn.author,
        audience: audienceLabel,
        audienceType: resolved.audienceType,
        targetYears: resolved.targetYears
      });
    }

    addCustomActivity(
      'HOD Announcement Broadcasted',
      `"${newAnn.title}" sent to ${audienceLabel}`,
      'Circular',
      'Bell'
    );

    showToast(`Announcement broadcasted to ${audienceLabel}!`, 'success');
    return newAnn;
  };

  const deleteHodAnnouncement = (id) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    if (supabase) {
      runDbWrite('delete announcement', supabase.from('announcements').delete().eq('id', id));
    }
    showToast('Announcement deleted.', 'info');
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return (
    <PortalContext.Provider
      value={{
        events,
        announcements,
        notifications,
        activityLog,
        searchQuery,
        setSearchQuery,
        selectedEventModal,
        setSelectedEventModal,
        openEventModal: (event) => setSelectedEventModal(event),
        closeEventModal: () => setSelectedEventModal(null),
        toggleEventRegistration,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        unreadNotificationsCount,
        addCustomActivity,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        toast,
        showToast,
        leaves,
        applyLeave,
        updateLeaveStatus,
        assignments,
        createAssignment,
        submitAssignment,
        deleteAssignment,
        approveEvent,
        rejectEvent,
        createHodEvent,
        sendHodAnnouncement,
        deleteHodAnnouncement,
        supabaseStatus
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const context = useContext(PortalContext);
  if (!context) {
    throw new Error('usePortal must be used within a PortalProvider');
  }
  return context;
}
