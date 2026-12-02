/**
 * UniTrack - Academic Week Calendar & Exam Countdowns
 * Clean MVVM Architecture
 */

import React, { useEffect, useState } from 'react';
import { useCalendarViewModel } from './viewmodels/useCalendarViewModel.ts';
import { useNotificationsViewModel } from './viewmodels/useNotificationsViewModel.ts';
import { Navbar } from './components/Navbar.tsx';
import { TimetableHeader } from './components/TimetableHeader.tsx';
import { TimetableGrid } from './components/TimetableGrid.tsx';
import { AddEditClassModal } from './components/AddEditClassModal.tsx';
import { CountdownsView } from './components/CountdownsView.tsx';
import { WidgetView } from './components/WidgetView.tsx';
import { PostcardsView } from './components/PostcardsView.tsx';
import { SettingsTab } from './components/SettingsTab.tsx';
import { AndroidDownloadModal } from './components/AndroidDownloadModal.tsx';
import { NotificationToasts, OfflineBanner } from './components/NotificationToasts.tsx';
import { ClassEvent, DayOfWeek } from './domain/types.ts';
import { getDayOfWeekFromDate } from './domain/calendarLogic.ts';

export default function App() {
  const {
    semester,
    countdowns,
    setCountdowns,
    postcards,
    settings,
    setSettings,
    theme,
    setTheme,
    currentDate,
    currentAcademicWeek,
    selectedWeek,
    setSelectedWeek,
    selectedWeekParity,
    parityOverride,
    setParityOverride,
    effectiveParity,
    selectedDayFilter,
    setSelectedDayFilter,
    selectedTypeFilter,
    setSelectedTypeFilter,
    searchQuery,
    setSearchQuery,
    timetableByDay,
    nextUpcoming,
    addClass,
    updateClass,
    deleteClass,
    moveClass,
    addPostcard,
    updatePostcard,
    deletePostcard,
    togglePostcardPin,
    toggleChecklistItem,
    addVacation,
    deleteVacation,
    updateSemester,
    exportToJson,
    importFromJson,
    resetToSampleData,
  } = useCalendarViewModel();

  // Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('unitrack_dark_mode');
      if (saved !== null) return saved === 'true';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('unitrack_dark_mode', String(isDarkMode));
    } catch {
      // ignore
    }
  }, [isDarkMode]);

  // Sync chosen theme accent to documentElement and meta theme-color for complete ambiental ambiance
  useEffect(() => {
    const accent = theme?.accent || 'indigo';
    document.documentElement.setAttribute('data-theme-accent', accent);

    const themeColors: Record<string, string> = {
      indigo: '#4f46e5',
      blue: '#2563eb',
      emerald: '#059669',
      purple: '#7c3aed',
      rose: '#e11d48',
      amber: '#d97706',
      cyan: '#0891b2',
    };

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeColors[accent] || '#4f46e5');
    }
  }, [theme?.accent]);

  // Active Tab - Desktop (Qt) removed
  const [activeTab, setActiveTab] = useState<
    'calendar' | 'countdowns' | 'widget' | 'notes' | 'settings'
  >('calendar');

  // Modals
  const [isAddClassModalOpen, setIsAddClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassEvent | null>(null);
  const [defaultDayForAdd, setDefaultDayForAdd] = useState<DayOfWeek>('Monday');
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);

  // Notifications
  const {
    toasts,
    dismissToast,
    requestNotificationPermission,
    sendNotification,
    testNotification,
  } = useNotificationsViewModel(settings, setSettings);

  // Periodic check for upcoming class notification (every 30 seconds)
  useEffect(() => {
    if (!settings.enabled) return;

    if (
      nextUpcoming &&
      nextUpcoming.startsInMinutes <= settings.classAlertMinutes &&
      nextUpcoming.startsInMinutes > 0
    ) {
      const alertKey = `alert_${nextUpcoming.classEvent.id}_${new Date().toDateString()}`;
      const lastSent = sessionStorage.getItem(alertKey);
      if (!lastSent) {
        sendNotification(
          `🔔 Class Starting Soon: [${nextUpcoming.classEvent.code}]`,
          `${nextUpcoming.classEvent.title} begins in ${nextUpcoming.startsInMinutes} min in ${nextUpcoming.classEvent.room}`,
          'class'
        );
        sessionStorage.setItem(alertKey, 'true');
      }
    }
  }, [nextUpcoming, settings.enabled, settings.classAlertMinutes, sendNotification]);

  const handleOpenAddClass = (day?: DayOfWeek) => {
    setEditingClass(null);
    if (day) setDefaultDayForAdd(day);
    setIsAddClassModalOpen(true);
  };

  const handleEditClass = (cls: ClassEvent) => {
    setEditingClass(cls);
    setIsAddClassModalOpen(true);
  };

  const handleSaveClass = (data: Omit<ClassEvent, 'id'>, id?: string) => {
    if (id && editingClass) {
      updateClass({ ...editingClass, ...data });
    } else {
      addClass(data);
    }
  };

  // Today's classes for widget
  const todayName = getDayOfWeekFromDate(currentDate);
  const todayClasses = timetableByDay[todayName] || [];

  return (
    <div
      data-theme-accent={theme.accent}
      className="relative min-h-screen text-slate-900 dark:text-slate-100 transition-colors flex flex-col font-sans selection:bg-[var(--theme-primary)] selection:text-white"
    >
      {/* Ambiental Atmospheric Glow Layers */}
      <div className="app-ambient-glow" />
      <div className="app-ambient-bottom-glow" />

      {/* Top Navbar with Upper Left Logo & Android Button */}
      <Navbar
        currentWeekInfo={currentAcademicWeek}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        onExportJson={exportToJson}
        onImportJson={importFromJson}
        settings={settings}
        onUpdateSettings={setSettings}
        onRequestNotificationPermission={requestNotificationPermission}
        onTestNotification={testNotification}
        onOpenAndroidModal={() => setIsAndroidModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 mx-auto max-w-7xl w-full px-3 py-6 sm:px-6 space-y-6">
        {activeTab === 'calendar' && (
          <div className="space-y-6">
            <TimetableHeader
              semester={semester}
              selectedWeek={selectedWeek}
              setSelectedWeek={setSelectedWeek}
              selectedWeekParity={selectedWeekParity}
              parityOverride={parityOverride}
              setParityOverride={setParityOverride}
              effectiveParity={effectiveParity}
              selectedDayFilter={selectedDayFilter}
              setSelectedDayFilter={setSelectedDayFilter}
              selectedTypeFilter={selectedTypeFilter}
              setSelectedTypeFilter={setSelectedTypeFilter}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              currentWeekInfo={currentAcademicWeek}
              onOpenAddModal={() => handleOpenAddClass()}
              nextUpcoming={nextUpcoming}
              currentDate={currentDate}
            />

            <TimetableGrid
              timetableByDay={timetableByDay}
              selectedDayFilter={selectedDayFilter}
              searchQuery={searchQuery}
              onEditClass={handleEditClass}
              onDeleteClass={(id) => {
                const cls = Object.values(timetableByDay).flat().find((c) => c.id === id);
                if (window.confirm(`Delete "${cls?.title ?? 'this class'}" from your schedule?`)) {
                  deleteClass(id);
                }
              }}
              onAddClassForDay={handleOpenAddClass}
              onMoveClass={moveClass}
            />
          </div>
        )}

        {activeTab === 'countdowns' && (
          <CountdownsView
            countdowns={countdowns}
            setCountdowns={setCountdowns}
          />
        )}

        {activeTab === 'widget' && (
          <WidgetView
            currentWeekInfo={currentAcademicWeek}
            nextUpcoming={nextUpcoming}
            todayClasses={todayClasses}
            countdowns={countdowns}
            onOpenClassModal={() => handleOpenAddClass()}
          />
        )}

        {activeTab === 'notes' && (
          <PostcardsView
            postcards={postcards}
            onAddPostcard={addPostcard}
            onUpdatePostcard={updatePostcard}
            onDeletePostcard={deletePostcard}
            onTogglePin={togglePostcardPin}
            onToggleChecklist={toggleChecklistItem}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            theme={theme}
            onUpdateTheme={setTheme}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            settings={settings}
            onUpdateSettings={setSettings}
            onRequestNotificationPermission={requestNotificationPermission}
            onTestNotification={testNotification}
            semester={semester}
            onUpdateSemester={updateSemester}
            onAddVacation={addVacation}
            onDeleteVacation={deleteVacation}
            onExportJson={exportToJson}
            onImportJson={importFromJson}
            onResetToSampleData={resetToSampleData}
            onOpenAndroidModal={() => setIsAndroidModalOpen(true)}
          />
        )}
      </main>

      {/* Modals & Overlays */}
      <AddEditClassModal
        isOpen={isAddClassModalOpen}
        onClose={() => setIsAddClassModalOpen(false)}
        onSave={handleSaveClass}
        initialClass={editingClass}
        onDelete={deleteClass}
        defaultDay={defaultDayForAdd}
      />

      {/* Android & Mobile Download Modal */}
      <AndroidDownloadModal
        isOpen={isAndroidModalOpen}
        onClose={() => setIsAndroidModalOpen(false)}
      />

      {/* Floating Notifications & Toasts */}
      <NotificationToasts toasts={toasts} onDismiss={dismissToast} />

      {/* Offline Status */}
      <OfflineBanner />
    </div>
  );
}
