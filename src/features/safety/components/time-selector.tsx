import { Text } from '@/shared/ui/typography';
import { useState, useMemo, useCallback } from 'react';
import { SymbolView } from 'expo-symbols';
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { localDate } from '../model/safety';

interface TimeSelectorProps {
  label: string;
  value: string; // YYYY-MM-DD HH:mm
  onChange: (val: string) => void;
  referenceDate?: Date;
  durationPresets?: boolean;
}

const PAD = (n: number) => String(n).padStart(2, '0');

function parseTimeString(val: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(val.trim());
  if (match) {
    const [, y, m, d, h, min] = match;
    const date = new Date(Number(y), Number(m) - 1, Number(d), Number(h), Number(min));
    if (!isNaN(date.getTime())) return date;
  }
  return new Date();
}

function formatDisplayDate(date: Date): string {
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear();

  if (isToday) return 'Today';
  if (isTomorrow) return 'Tomorrow';
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatDisplayTime(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${PAD(minutes)} ${ampm}`;
}

const DIAL_SIZE = 220;
const RADIUS = 80;
const CENTER = DIAL_SIZE / 2;

export function SleekTimeSelector({
  label,
  value,
  onChange,
  referenceDate,
  durationPresets = false,
}: TimeSelectorProps) {
  const { colors } = useAppTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'time' | 'date'>('time');
  const [pickerMode, setPickerMode] = useState<'hour' | 'minute'>('hour');

  const currentDate = useMemo(() => parseTimeString(value), [value]);

  // Temporary staging state inside the modal
  const [tempDate, setTempDate] = useState<Date>(currentDate);

  function openModal() {
    setTempDate(parseTimeString(value));
    setActiveTab('time');
    setPickerMode('hour');
    setModalVisible(true);
  }

  function handleConfirm() {
    onChange(localDate(tempDate));
    setModalVisible(false);
  }

  function handleCancel() {
    setModalVisible(false);
  }

  const hours24 = tempDate.getHours();
  const currentAmpm: 'AM' | 'PM' = hours24 >= 12 ? 'PM' : 'AM';
  const currentHour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const currentMinute = tempDate.getMinutes();

  function setHour(h12: number) {
    const next = new Date(tempDate);
    let h24 = h12 % 12;
    if (currentAmpm === 'PM') h24 += 12;
    next.setHours(h24);
    setTempDate(next);
    // Auto advance to minute mode like standard Material 3 picker
    setPickerMode('minute');
  }

  function setMinute(m: number) {
    const next = new Date(tempDate);
    next.setMinutes(m);
    setTempDate(next);
  }

  function toggleAmpm(target: 'AM' | 'PM') {
    if (target === currentAmpm) return;
    const next = new Date(tempDate);
    let h24 = next.getHours();
    if (target === 'PM' && h24 < 12) h24 += 12;
    if (target === 'AM' && h24 >= 12) h24 -= 12;
    next.setHours(h24);
    setTempDate(next);
  }

  function setDate(targetDay: Date) {
    const next = new Date(tempDate);
    next.setFullYear(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate());
    setTempDate(next);
  }

  // Dial touch interaction
  const handleDialTouch = useCallback(
    (x: number, y: number) => {
      const dx = x - CENTER;
      const dy = y - CENTER;
      let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      if (angle < 0) angle += 360;

      if (pickerMode === 'hour') {
        let h = Math.round(angle / 30);
        if (h === 0) h = 12;
        setHour(h);
      } else {
        // Snap to nearest 5 minutes for easy tapping
        let m = Math.round(angle / 6);
        if (m === 60) m = 0;
        // Snap to multiple of 5 if close
        const remainder = m % 5;
        if (remainder <= 1) m -= remainder;
        else if (remainder >= 4) m += 5 - remainder;
        if (m === 60) m = 0;
        setMinute(m);
      }
    },
    [pickerMode, currentAmpm, tempDate],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          handleDialTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
        onPanResponderMove: (evt) => {
          handleDialTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        },
      }),
    [handleDialTouch],
  );

  // Angle calculations for the dial hand
  const handAngle = useMemo(() => {
    if (pickerMode === 'hour') {
      return (currentHour12 % 12) * 30;
    }
    return currentMinute * 6;
  }, [pickerMode, currentHour12, currentMinute]);

  const handRad = (handAngle - 90) * (Math.PI / 180);
  const knobX = CENTER + RADIUS * Math.cos(handRad);
  const knobY = CENTER + RADIUS * Math.sin(handRad);

  // Month days generator for Date Tab
  const calendarDays = useMemo(() => {
    const year = tempDate.getFullYear();
    const month = tempDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: { day: number | null; date: Date | null }[] = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null, date: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push({ day: d, date: new Date(year, month, d) });
    }
    return days;
  }, [tempDate]);

  function changeMonth(delta: number) {
    const next = new Date(tempDate);
    next.setMonth(next.getMonth() + delta);
    setTempDate(next);
  }

  function applyDuration(hours: number) {
    const base = referenceDate ? new Date(referenceDate) : new Date();
    const next = new Date(base.getTime() + hours * 3600000);
    onChange(localDate(next));
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.fieldLabel, { color: colors.muted }]}>{label}</Text>

      {/* Sleek Outlined Material Input Trigger */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDisplayDate(currentDate)} at ${formatDisplayTime(currentDate)}`}
        onPress={openModal}
        style={[
          styles.inputTrigger,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.triggerContent}>
          <Text style={[styles.primaryDisplay, { color: colors.text }]}>
            {formatDisplayTime(currentDate)}
          </Text>
          <View style={styles.badgeSeparator} />
          <Text style={[styles.secondaryDisplay, { color: colors.muted }]}>
            {formatDisplayDate(currentDate)}
          </Text>
        </View>

        <View style={[styles.iconPill, { backgroundColor: colors.subtle }]}>
          <SymbolView
            name={{ ios: 'calendar.badge.clock', android: 'event', web: 'event' }}
            size={17}
            weight="semibold"
            tintColor={colors.primary}
          />
        </View>
      </Pressable>

      {/* Quick Duration Chips for Expected Return */}
      {durationPresets && (
        <View style={styles.durationBar}>
          {[1, 2, 3, 4, 6].map((hrs) => (
            <Pressable
              key={hrs}
              accessibilityRole="button"
              onPress={() => applyDuration(hrs)}
              style={[
                styles.durationChip,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.durationChipText, { color: colors.text }]}>
                +{hrs}h
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Official Library-Grade Material 3 Time & Date Dialog Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancel}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.dialogCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Dialog Top Navigation: Time vs Date Mode */}
            <View style={styles.tabHeader}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setActiveTab('time')}
                style={[
                  styles.tabBtn,
                  activeTab === 'time' && {
                    borderBottomColor: colors.primary,
                    borderBottomWidth: 2.5,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color: activeTab === 'time' ? colors.primary : colors.muted,
                      fontWeight: activeTab === 'time' ? '700' : '500',
                    },
                  ]}
                >
                  TIME
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => setActiveTab('date')}
                style={[
                  styles.tabBtn,
                  activeTab === 'date' && {
                    borderBottomColor: colors.primary,
                    borderBottomWidth: 2.5,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color: activeTab === 'date' ? colors.primary : colors.muted,
                      fontWeight: activeTab === 'date' ? '700' : '500',
                    },
                  ]}
                >
                  DATE
                </Text>
              </Pressable>
            </View>

            {/* TAB 1: Material 3 Clock Dial */}
            {activeTab === 'time' && (
              <View style={styles.timePickerBody}>
                {/* Large Material 3 Digital Time Header */}
                <View style={styles.digitalHeader}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPickerMode('hour')}
                    style={[
                      styles.digitalBox,
                      {
                        backgroundColor:
                          pickerMode === 'hour'
                            ? colors.primary + '25'
                            : colors.subtle,
                        borderColor:
                          pickerMode === 'hour' ? colors.primary : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.digitalDigit,
                        {
                          color:
                            pickerMode === 'hour'
                              ? colors.primary
                              : colors.text,
                        },
                      ]}
                    >
                      {PAD(currentHour12)}
                    </Text>
                  </Pressable>

                  <Text style={[styles.digitalColon, { color: colors.text }]}>:</Text>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPickerMode('minute')}
                    style={[
                      styles.digitalBox,
                      {
                        backgroundColor:
                          pickerMode === 'minute'
                            ? colors.primary + '25'
                            : colors.subtle,
                        borderColor:
                          pickerMode === 'minute'
                            ? colors.primary
                            : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.digitalDigit,
                        {
                          color:
                            pickerMode === 'minute'
                              ? colors.primary
                              : colors.text,
                        },
                      ]}
                    >
                      {PAD(currentMinute)}
                    </Text>
                  </Pressable>

                  {/* AM / PM Segmented Control */}
                  <View
                    style={[
                      styles.ampmSegment,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.subtle,
                      },
                    ]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => toggleAmpm('AM')}
                      style={[
                        styles.ampmHalf,
                        currentAmpm === 'AM' && {
                          backgroundColor: colors.primary,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.ampmHalfText,
                          {
                            color:
                              currentAmpm === 'AM'
                                ? colors.onPrimary
                                : colors.text,
                            fontWeight: currentAmpm === 'AM' ? '700' : '600',
                          },
                        ]}
                      >
                        AM
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => toggleAmpm('PM')}
                      style={[
                        styles.ampmHalf,
                        currentAmpm === 'PM' && {
                          backgroundColor: colors.primary,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.ampmHalfText,
                          {
                            color:
                              currentAmpm === 'PM'
                                ? colors.onPrimary
                                : colors.text,
                            fontWeight: currentAmpm === 'PM' ? '700' : '600',
                          },
                        ]}
                      >
                        PM
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* The Circular Clock Face Dial */}
                <View
                  style={[
                    styles.clockFace,
                    {
                      backgroundColor: colors.subtle,
                    },
                  ]}
                  {...panResponder.panHandlers}
                >
                  {/* Center Dot */}
                  <View
                    style={[
                      styles.clockCenterDot,
                      { backgroundColor: colors.primary },
                    ]}
                  />

                  {/* Clock Hand Line */}
                  <View
                    style={[
                      styles.clockHandLine,
                      {
                        backgroundColor: colors.primary,
                        transform: [
                          { translateY: -RADIUS / 2 },
                          { rotate: `${handAngle}deg` },
                          { translateY: RADIUS / 2 },
                        ],
                      },
                    ]}
                  />

                  {/* Active Knob Indicator */}
                  <View
                    pointerEvents="none"
                    style={[
                      styles.clockHandKnob,
                      {
                        left: knobX - 18,
                        top: knobY - 18,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />

                  {/* Numbers positioned in 360° circle */}
                  {pickerMode === 'hour'
                    ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h, i) => {
                        const deg = i * 30 - 90;
                        const rad = deg * (Math.PI / 180);
                        const numX = CENTER + RADIUS * Math.cos(rad);
                        const numY = CENTER + RADIUS * Math.sin(rad);
                        const isSelected = currentHour12 === h;

                        return (
                          <View
                            key={h}
                            pointerEvents="none"
                            style={[
                              styles.numberWrapper,
                              { left: numX - 16, top: numY - 16 },
                            ]}
                          >
                            <Text
                              style={[
                                styles.dialNumber,
                                {
                                  color: isSelected
                                    ? colors.onPrimary
                                    : colors.text,
                                  fontWeight: isSelected ? '700' : '500',
                                },
                              ]}
                            >
                              {h}
                            </Text>
                          </View>
                        );
                      })
                    : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m, i) => {
                        const deg = i * 30 - 90;
                        const rad = deg * (Math.PI / 180);
                        const numX = CENTER + RADIUS * Math.cos(rad);
                        const numY = CENTER + RADIUS * Math.sin(rad);
                        const isSelected = currentMinute === m;

                        return (
                          <View
                            key={m}
                            pointerEvents="none"
                            style={[
                              styles.numberWrapper,
                              { left: numX - 16, top: numY - 16 },
                            ]}
                          >
                            <Text
                              style={[
                                styles.dialNumber,
                                {
                                  color: isSelected
                                    ? colors.onPrimary
                                    : colors.text,
                                  fontWeight: isSelected ? '700' : '500',
                                  fontSize: 13,
                                },
                              ]}
                            >
                              {PAD(m)}
                            </Text>
                          </View>
                        );
                      })}
                </View>
              </View>
            )}

            {/* TAB 2: Library-Grade Calendar Grid */}
            {activeTab === 'date' && (
              <View style={styles.calendarBody}>
                {/* Month Switcher Header */}
                <View style={styles.monthHeader}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => changeMonth(-1)}
                    style={[styles.monthNavBtn, { backgroundColor: colors.subtle }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>‹</Text>
                  </Pressable>

                  <Text style={[styles.monthTitle, { color: colors.text }]}>
                    {tempDate.toLocaleDateString([], {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => changeMonth(1)}
                    style={[styles.monthNavBtn, { backgroundColor: colors.subtle }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>›</Text>
                  </Pressable>
                </View>

                {/* Day of Week Headers */}
                <View style={styles.weekDaysRow}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, idx) => (
                    <Text
                      key={idx}
                      style={[styles.weekDayHeader, { color: colors.muted }]}
                    >
                      {wd}
                    </Text>
                  ))}
                </View>

                {/* Days Grid */}
                <View style={styles.calendarGrid}>
                  {calendarDays.map((item, idx) => {
                    if (!item.date) {
                      return <View key={idx} style={styles.calendarCell} />;
                    }

                    const isSelected =
                      item.date.getFullYear() === tempDate.getFullYear() &&
                      item.date.getMonth() === tempDate.getMonth() &&
                      item.date.getDate() === tempDate.getDate();

                    const today = new Date();
                    const isToday =
                      item.date.getFullYear() === today.getFullYear() &&
                      item.date.getMonth() === today.getMonth() &&
                      item.date.getDate() === today.getDate();

                    return (
                      <Pressable
                        key={idx}
                        accessibilityRole="button"
                        onPress={() => setDate(item.date!)}
                        style={[
                          styles.calendarCell,
                          isSelected && {
                            backgroundColor: colors.primary,
                            borderRadius: 18,
                          },
                          !isSelected && isToday && {
                            borderColor: colors.primary,
                            borderWidth: 1,
                            borderRadius: 18,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.calendarDayText,
                            {
                              color: isSelected
                                ? colors.onPrimary
                                : isToday
                                  ? colors.primary
                                  : colors.text,
                              fontWeight: isSelected || isToday ? '700' : '500',
                            },
                          ]}
                        >
                          {item.day}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Dialog Footer Actions (Cancel / OK) */}
            <View style={styles.dialogActions}>
              <Pressable
                accessibilityRole="button"
                onPress={handleCancel}
                style={styles.actionBtn}
              >
                <Text style={[styles.actionBtnText, { color: colors.muted }]}>
                  CANCEL
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={handleConfirm}
                style={[
                  styles.actionBtn,
                  styles.confirmBtn,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.actionBtnText,
                    { color: colors.onPrimary, fontWeight: '700' },
                  ]}
                >
                  CONFIRM
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  inputTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 0,
  },
  triggerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryDisplay: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  badgeSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#888',
    opacity: 0.5,
  },
  secondaryDisplay: {
    fontSize: 13,
    fontWeight: '500',
  },
  iconPill: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 22,
    borderWidth: 0,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 24,
  },
  tabHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.2)',
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabBtnText: {
    fontSize: 13,
    letterSpacing: 0.8,
  },
  timePickerBody: {
    alignItems: 'center',
    gap: 10,
  },
  digitalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  digitalBox: {
    width: 68,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitalDigit: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  digitalColon: {
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 4,
  },
  ampmSegment: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    width: 48,
  },
  ampmHalf: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ampmHalfText: {
    fontSize: 12,
  },
  clockFace: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    borderRadius: DIAL_SIZE / 2,
    position: 'relative',
  },
  clockCenterDot: {
    position: 'absolute',
    left: CENTER - 4,
    top: CENTER - 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    zIndex: 10,
  },
  clockHandLine: {
    position: 'absolute',
    left: CENTER - 1,
    top: CENTER - RADIUS,
    width: 2,
    height: RADIUS,
    zIndex: 4,
  },
  clockHandKnob: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    zIndex: 5,
  },
  numberWrapper: {
    position: 'absolute',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 8,
  },
  dialNumber: {
    fontSize: 15,
  },
  calendarBody: {
    paddingVertical: 2,
    gap: 8,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  monthNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  weekDaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  weekDayHeader: {
    width: 36,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  calendarCell: {
    width: '14.28%',
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDayText: {
    fontSize: 13,
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 12,
  },
  actionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  confirmBtn: {
    paddingHorizontal: 20,
  },
  actionBtnText: {
    fontSize: 13,
    letterSpacing: 0.6,
  },
});
