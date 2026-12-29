import React, { createContext, useContext, useState, useEffect } from 'react';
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

  // Refresh active student profile from Supabase when logged in as a student
  useEffect(() => {
    if (!supabase || currentUser?.role !== 'student' || !currentUser?.registerNumber) return;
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

  const loginStudent = (registerNumber, password, remember = true) => {
    const cleanReg = (registerNumber || '').trim();
    const cleanPass = (password || '').trim();

    if (!cleanReg || !cleanPass) {
      return { success: false, message: 'Please enter both Register Number and Password.' };
    }

    // Match against registered year-specific student accounts (1st - 4th Year)
    const matchedAccount = studentAccounts.find(
      (acc) => acc.registerNumber.toLowerCase() === cleanReg.toLowerCase()
    );

    if (!matchedAccount) {
      return { success: false, message: 'Invalid Register Number. Please check your university credentials.' };
    }

    if (cleanPass !== matchedAccount.password) {
      return { success: false, message: 'Incorrect password. Please try again.' };
    }

    // Omit password field from stored profile
    const { password: _pw, ...profileFields } = matchedAccount;
    const nextProfile =
      studentProfile?.registerNumber === matchedAccount.registerNumber
        ? { ...profileFields, ...studentProfile, year: matchedAccount.year, semester: matchedAccount.semester }
        : profileFields;

    setStudentProfile(nextProfile);

    // Accept student login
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

    if (
      cleanId.toLowerCase() !== demoCredentials.faculty.facultyId.toLowerCase() ||
      cleanPass !== demoCredentials.faculty.password
    ) {
      return { success: false, message: 'Invalid Faculty ID or Password.' };
    }

    const userObj = {
      role: 'faculty',
      facultyId: demoCredentials.faculty.facultyId,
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

    if (
      cleanId.toLowerCase() !== demoCredentials.hod.hodId.toLowerCase() ||
      cleanPass !== demoCredentials.hod.password
    ) {
      return { success: false, message: 'Invalid HOD ID or Password.' };
    }

    const userObj = {
      role: 'hod',
      hodId: demoCredentials.hod.hodId,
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
  };

  const updateProfile = (updatedFields) => {
    setStudentProfile((prev) => {
      const next = { ...prev, ...updatedFields };
      // Also update currentUser name if name changed
      if (updatedFields.name && currentUser?.role === 'student') {
        setCurrentUser((u) => ({ ...u, name: updatedFields.name }));
      }
      if (supabase && next.registerNumber) {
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
