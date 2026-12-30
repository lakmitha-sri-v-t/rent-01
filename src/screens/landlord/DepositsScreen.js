import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';
import {
  COLLECTIONS,
  createDocument,
  updateDocument,
  subscribeByField,
} from '../../services/firestoreService';
import { COLORS, RADIUS, SPACING } from '../../theme/theme';
import {
  Badge,
  Button,
  Card,
  ChipFilter,
  EmptyState,
  Input,
  ScreenHeader,
} from '../../components/UI';
import { formatCurrency, formatDate } from '../../utils/format';

export default function DepositsScreen({ navigation }) {
  const { user } = useAuth();
  const [deposits, setDeposits] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tenantId: '',
    amount: '',
    collectedDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.DEPOSITS, 'landlordId', user.uid, setDeposits);
    const u2 = subscribeByField(COLLECTIONS.TENANTS, 'landlordId', user.uid, setTenants);
    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  const handleSave = async () => {
    const tenant = tenants.find((t) => t.id === form.tenantId);
    if (!tenant || !form.amount) {
      showAlert('Validation', 'Select a tenant and enter deposit amount.');
      return;
    }
    setSaving(true);
    try {
      await createDocument(COLLECTIONS.DEPOSITS, {
        landlordId: user.uid,
        tenantId: tenant.id,
        tenantUserId: tenant.userId || '',
        tenantName: tenant.name,
        flatNumber: tenant.flatNumber || '',
        propertyName: tenant.propertyName || '',
        amount: Number(form.amount) || 0,
        collectedDate: form.collectedDate,
        refundAmount: 0,
        refundDate: '',
        status: 'held',
        notes: form.notes.trim(),
      });
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        `Security deposit for ${tenant.name} has been successfully saved.`
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save deposit details.');
    } finally {
      setSaving(false);
    }
  };

  const handleRefund = (dep) => {
    showAlert('Refund Deposit', `Mark deposit of ${formatCurrency(dep.amount)} as refunded?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm Refund',
        onPress: async () => {
          try {
            await updateDocument(COLLECTIONS.DEPOSITS, dep.id, {
              status: 'refunded',
              refundAmount: dep.amount,
              refundDate: new Date().toISOString().slice(0, 10),
            });
          } catch (err) {
            showAlert('Error', err.message || 'Could not update deposit.');
          }
        },
      },
    ]);
  };

  const totalHeld = deposits
    .filter((d) => d.status === 'held')
    .reduce((s, d) => s + (Number(d.amount) || 0), 0);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Security Deposits"
        subtitle={`Currently held: ${formatCurrency(totalHeld)}`}
        rightIcon="add"
        onRightPress={() => {
          const first = tenants[0];
          setForm({
            tenantId: first?.id || '',
            amount: first ? String(first.depositAmount || '') : '',
            collectedDate: new Date().toISOString().slice(0, 10),
            notes: '',
          });
          setModalOpen(true);
        }}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {deposits.length === 0 ? (
          <EmptyState
            icon="shield-checkmark-outline"
            title="No Deposits Tracked"
            subtitle="Record security deposits collected from tenants and track refunds."
            actionLabel="Add Deposit"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          deposits.map((d) => (
            <Card key={d.id}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.title}>{d.tenantName}</Text>
                  <Text style={styles.sub}>
                    {d.propertyName} • Flat {d.flatNumber}
                  </Text>
                </View>
                <Badge label={d.status} tone={d.status === 'refunded' ? 'info' : 'green'} />
              </View>
              <Text style={styles.amount}>{formatCurrency(d.amount)}</Text>
              <Text style={styles.meta}>Collected: {formatDate(d.collectedDate)}</Text>
              {d.status === 'refunded' ? (
                <Text style={styles.meta}>Refunded: {formatDate(d.refundDate)}</Text>
              ) : (
                <Button
                  title="Mark as Refunded"
                  variant="outline"
                  onPress={() => handleRefund(d)}
                  style={{ marginTop: 12, height: 40 }}
                />
              )}
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Record Security Deposit</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.lbl}>Select Tenant</Text>
              <ChipFilter
                options={tenants.map((t) => ({ label: `${t.name} (${t.flatNumber || '—'})`, value: t.id }))}
                selected={form.tenantId}
                onSelect={(v) => {
                  const t = tenants.find((x) => x.id === v);
                  setForm({ ...form, tenantId: v, amount: t ? String(t.depositAmount || '') : '' });
                }}
              />
              <Input label="Deposit Amount (₹)" value={form.amount} onChangeText={(v) => setForm({ ...form, amount: v })} keyboardType="numeric" />
              <Input label="Collected Date (YYYY-MM-DD)" value={form.collectedDate} onChangeText={(v) => setForm({ ...form, collectedDate: v })} />
              <Input label="Notes" value={form.notes} onChangeText={(v) => setForm({ ...form, notes: v })} multiline />
              <View style={styles.modalBtns}>
                <Button title="Cancel" variant="soft" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
                <Button title="Save" onPress={handleSave} loading={saving} style={{ flex: 1 }} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, paddingBottom: 40 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  sub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  amount: { fontSize: 20, fontWeight: '800', color: COLORS.greenDark, marginTop: 10 },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '85%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
