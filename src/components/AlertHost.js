import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { registerWebAlert } from '../utils/alert';
import { COLORS, RADIUS, SHADOW, SPACING } from '../theme/theme';

const TONE_STYLES = {
  success: { color: COLORS.greenDark, bg: COLORS.greenSoft, icon: 'checkmark-circle' },
  error: { color: COLORS.danger, bg: COLORS.dangerSoft, icon: 'alert-circle' },
  info: { color: COLORS.info, bg: COLORS.infoSoft, icon: 'information-circle' },
};

function getTone(title) {
  if (/success|saved|updated|sent|ready|generated|scheduled/i.test(title || '')) return 'success';
  if (/error|fail|invalid|required|validation|missing/i.test(title || '')) return 'error';
  return 'info';
}

export default function AlertHost() {
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;

    registerWebAlert((title, message, buttons) => {
      clearTimeout(timer.current);
      if (buttons?.length) {
        setToast(null);
        setDialog({ title, message, buttons });
        return;
      }
      setDialog(null);
      setToast({ title, message, tone: getTone(title) });
      timer.current = setTimeout(() => setToast(null), 4500);
    });

    return () => {
      clearTimeout(timer.current);
      registerWebAlert(null);
    };
  }, []);

  if (Platform.OS !== 'web') return null;

  const closeDialog = () => setDialog(null);

  return (
    <>
      {toast ? (
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => setToast(null)}
          style={styles.toastWrap}
          accessibilityLiveRegion="polite"
        >
          <View style={[styles.toast, SHADOW.elevated]}>
            <View style={[styles.iconWrap, { backgroundColor: TONE_STYLES[toast.tone].bg }]}>
              <Ionicons name={TONE_STYLES[toast.tone].icon} size={24} color={TONE_STYLES[toast.tone].color} />
            </View>
            <View style={styles.toastText}>
              <Text style={styles.toastTitle}>{toast.title}</Text>
              {toast.message ? <Text style={styles.toastMsg}>{toast.message}</Text> : null}
            </View>
            <Ionicons name="close" size={18} color={COLORS.textMuted} />
          </View>
        </TouchableOpacity>
      ) : null}

      <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={closeDialog}>
        <View style={styles.backdrop}>
          <View style={[styles.dialog, SHADOW.elevated]}>
            <View style={[styles.iconWrap, { backgroundColor: TONE_STYLES[getTone(dialog?.title)].bg }]}>
              <Ionicons
                name={TONE_STYLES[getTone(dialog?.title)].icon}
                size={28}
                color={TONE_STYLES[getTone(dialog?.title)].color}
              />
            </View>
            <Text style={styles.dialogTitle}>{dialog?.title}</Text>
            {dialog?.message ? <Text style={styles.dialogMsg}>{dialog.message}</Text> : null}
            <View style={styles.dialogBtns}>
              {(dialog?.buttons || []).map((btn, idx) => {
                const destructive = btn.style === 'destructive';
                const cancel = btn.style === 'cancel';
                return (
                  <TouchableOpacity
                    key={`${btn.text}-${idx}`}
                    onPress={() => {
                      closeDialog();
                      btn.onPress?.();
                    }}
                    style={[
                      styles.dialogBtn,
                      cancel && styles.dialogBtnSoft,
                      destructive && styles.dialogBtnDanger,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dialogBtnText,
                        (cancel || destructive) && { color: cancel ? COLORS.navy : COLORS.white },
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
    paddingHorizontal: SPACING.lg,
  },
  toast: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: { flex: 1 },
  toastTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  toastMsg: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 58, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    alignItems: 'center',
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
    textAlign: 'center',
    marginTop: 12,
  },
  dialogMsg: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  dialogBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
  dialogBtn: {
    flex: 1,
    backgroundColor: COLORS.green,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogBtnSoft: { backgroundColor: COLORS.navySoft },
  dialogBtnDanger: { backgroundColor: COLORS.danger },
  dialogBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
});
