import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initialStudentData, studentAccounts, demoCredentials } from '../data/mockData';
import { supabase } from '../lib/supabase';
import { mapStudentFromDb, mapStudentToDb } from '../lib/supabaseMappers';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_auth_user');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed reading user from localStorage', e);
    }
    return null;
  });

  const [studentProfile, setStudentProfile] = useState(() => {
    try {
      const stored = localStorage.getItem('klu_student_profile');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed reading profile from localStorage', e);
    }
    return initialStudentData;
  });

  // Keep localStorage updated
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('klu_auth_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('klu_auth_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('klu_student_profile', JSON.stringify(studentProfile));
  }, [studentProfile]);

  // Map a Supabase Auth (Google OAuth) session to portal user + role
  const hydrateOAuthUser = useCallback(async (session) => {
    if (!session?.user?.email) return;

    const email = session.user.email.toLowerCase();
    const displayName =
      session.user.user_metadata?.full_name ||
      session.user.user_metadata?.name ||
      email.split('@')[0];

    const requestedRole = sessionStorage.getItem('klu_oauth_role') || 'student';
    sessionStorage.removeItem('klu_oauth_role');

    let roleRow = null;
    if (supabase) {
      try {
        const { data } = await supabase
          .from('user_roles')
          .select('*')
          .ilike('email', email)
          .maybeSingle();
        roleRow = data;
      } catch (e) {
        console.warn('Could not look up user_roles:', e);
      }
    }

    const resolvedRole = roleRow?.role || requestedRole || 'student';

    if (resolvedRole === 'hod') {
      setCurrentUser({
        role: 'hod',
        provider: 'google',
        email,
        hodId: roleRow?.hod_id || demoCredentials.hod.hodId,
        name: roleRow?.name || displayName,
        department: roleRow?.department || demoCredentials.hod.department,
        designation: roleRow?.designation || demoCredentials.hod.designation,
        loginTime: new Date().toISOString()
      });
      window.location.hash = '#/hod/dashboard';
    } else if (resolvedRole === 'faculty') {
      setCurrentUser({
        role: 'faculty',
        provider: 'google',
        email,
        facultyId: roleRow?.faculty_id || demoCredentials.faculty.facultyId,
        name: roleRow?.name || displayName,
        department: roleRow?.department || demoCredentials.faculty.department,
        designation: roleRow?.designation || demoCredentials.faculty.designation,
        loginTime: new Date().toISOString()
      });
      window.location.hash = '#/faculty/dashboard';
    } else {
      const regNo = roleRow?.register_number || `G-${session.user.id.slice(0, 8).toUpperCase()}`;
      let nextProfile = {
        ...initialStudentData,
        registerNumber: regNo,
        studentId: regNo,
        name: roleRow?.name || displayName,
        email,
        year: roleRow?.year || '3rd Year',
        semester: roleRow?.semester || 'Semester 5',
        section: roleRow?.section || 'B',
        batch: roleRow?.batch || '2024 - 2028',
        department: roleRow?.department || 'Computer Science and Engineering'
      };

      if (supabase && roleRow?.register_number) {
        try {
          const { data: sp } = await supabase
            .from('student_profiles')
            .select('*')
            .eq('register_number', roleRow.register_number)
            .maybeSingle();
          if (sp) nextProfile = mapStudentFromDb(sp);
        } catch {}
      }

      setStudentProfile(nextProfile);
      setCurrentUser({
        role: 'student',
        provider: 'google',
        email,
        registerNumber: nextProfile.registerNumber,
        name: nextProfile.name,
        department: nextProfile.department,
        deptShort: nextProfile.deptShort,
        year: nextProfile.year,
        semester: nextProfile.semester,
        section: nextProfile.section,
        batch: nextProfile.batch,
        cgpa: nextProfile.cgpa,
        attendance: nextProfile.attendance,
        advisor: nextProfile.advisor,
        avatar: nextProfile.name ? nextProfile.name.trim().charAt(0).toUpperCase() : 'S',
        loginTime: new Date().toISOString()
      });
      window.location.hash = '#/student/dashboard';
    }

    // Clean ?code=... query param added by PKCE redirect so URL stays tidy
    if (window.location.search && window.location.search.includes('code=')) {
      try {
        window.history.replaceState(null, '', '/' + (window.location.hash || '#/login'));
      } catch {}
    }
  }, []);

  // Listen for Supabase Auth session changes (Google OAuth redirect callback)
  useEffect(() => {
    if (!supabase) return;
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        hydrateOAuthUser(session);
      }
    });
    return () => {
      subscription?.subscription?.unsubscribe?.();
    };
  }, [hydrateOAuthUser]);

  // Refresh active student profile from Supabase when logged in as a student
  useEffect(() => {
    if (!supabase || currentUser?.role !== 'student' || !currentUser?.registerNumber) return;
    if (String(currentUser.registerNumber).startsWith('G-')) return;
    let active = true;
    supabase
      .from('student_profiles')
      .select('*')
      .eq('register_number', currentUser.registerNumber)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        const mapped = mapStudentFromDb(data);
        setStudentProfile(mapped);
        setCurrentUser((prev) =>
          prev && prev.role === 'student' && prev.registerNumber === mapped.registerNumber
            ? {
                ...prev,
                name: mapped.name,
                year: mapped.year,
                semester: mapped.semester,
                section: mapped.section,
                batch: mapped.batch,
                cgpa: mapped.cgpa,
                attendance: mapped.attendance,
                advisor: mapped.advisor,
                email: mapped.email,
                avatar: mapped.name ? mapped.name.trim().charAt(0).toUpperCase() : 'S'
              }
            : prev
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser?.role, currentUser?.registerNumber]);

  const loginWithGoogle = async (requestedRole = 'student') => {
    if (!supabase) {
      return { success: false, message: 'Supabase client is not configured.' };
    }
    try {
      sessionStorage.setItem('klu_oauth_role', requestedRole);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/'
        }
      });
      if (error) {
        return { success: false, message: error.message };
      }
      return { success: true };
    } catch (err) {
      return { success: false, message: err?.message || 'Google Sign-In failed to initialize.' };
    }
  };

  const loginStudent = (registerNumber, password, remember = true) => {
    const cleanReg = (registerNumber || '').trim();
    const cleanPass = (password || '').trim();

    if (!cleanReg || !cleanPass) {
      return { success: false, message: 'Please enter both Register Number and Password.' };
    }

    if (cleanPass.length < 4) {
      return { success: false, message: 'Password must be at least 4 characters.' };
    }

    const matchedAccount = studentAccounts.find(
      (acc) => acc.registerNumber.toLowerCase() === cleanReg.toLowerCase()
    );

    let nextProfile;
    if (matchedAccount) {
      const { password: _pw, ...profileFields } = matchedAccount;
      nextProfile =
        studentProfile?.registerNumber === matchedAccount.registerNumber
          ? { ...profileFields, ...studentProfile, year: matchedAccount.year, semester: matchedAccount.semester }
          : profileFields;
    } else {
      nextProfile = {
        ...studentProfile,
        registerNumber: cleanReg,
        studentId: cleanReg
      };
    }

    setStudentProfile(nextProfile);

    const userObj = {
      role: 'student',
      registerNumber: nextProfile.registerNumber,
      name: nextProfile.name,
      department: nextProfile.department,
      deptShort: nextProfile.deptShort,
      year: nextProfile.year,
      semester: nextProfile.semester,
      section: nextProfile.section,
      batch: nextProfile.batch,
      cgpa: nextProfile.cgpa,
      attendance: nextProfile.attendance,
      advisor: nextProfile.advisor,
      email: nextProfile.email,
      avatar: nextProfile.name ? nextProfile.name.trim().charAt(0).toUpperCase() : 'S',
      loginTime: new Date().toISOString()
    };

    setCurrentUser(userObj);
    return { success: true };
  };

  const loginFaculty = (facultyId, password) => {
    const cleanId = (facultyId || '').trim();
    const cleanPass = (password || '').trim();

    if (!cleanId || !cleanPass) {
      return { success: false, message: 'Please enter Faculty ID and Password.' };
    }

    const userObj = {
      role: 'faculty',
      facultyId: cleanId,
      name: demoCredentials.faculty.name,
      department: demoCredentials.faculty.department,
      designation: demoCredentials.faculty.designation,
      loginTime: new Date().toISOString()
    };

    setCurrentUser(userObj);
    return { success: true };
  };

  const loginHod = (hodId, password) => {
    const cleanId = (hodId || '').trim();
    const cleanPass = (password || '').trim();

    if (!cleanId || !cleanPass) {
      return { success: false, message: 'Please enter HOD ID and Password.' };
    }

    const userObj = {
      role: 'hod',
      hodId: cleanId,
      name: demoCredentials.hod.name,
      department: demoCredentials.hod.department,
      designation: demoCredentials.hod.designation,
      loginTime: new Date().toISOString()
    };

    setCurrentUser(userObj);
    return { success: true };
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('klu_auth_user');
    sessionStorage.removeItem('klu_oauth_role');
    if (supabase) {
      supabase.auth.signOut().catch(() => {});
    }
  };

  const updateProfile = (updatedFields) => {
    setStudentProfile((prev) => {
      const next = { ...prev, ...updatedFields };
      if (updatedFields.name && currentUser?.role === 'student') {
        setCurrentUser((u) => ({ ...u, name: updatedFields.name }));
      }
      if (supabase && next.registerNumber && !String(next.registerNumber).startsWith('G-')) {
        supabase
          .from('student_profiles')
          .upsert(mapStudentToDb(next), { onConflict: 'register_number' })
          .then(({ error }) => {
            if (error) console.warn('Supabase profile update failed:', error.message);
          })
          .catch(() => {});
      }
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        studentProfile,
        loginWithGoogle,
        loginStudent,
        loginFaculty,
        loginHod,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
