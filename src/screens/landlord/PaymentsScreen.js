import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { showAlert } from '../../utils/alert';
import { useAuth } from '../../context/AuthContext';
import {
  COLLECTIONS,
  createDocument,
  createNotification,
  subscribeByField,
} from '../../services/firestoreService';
import { scheduleRentReminder } from '../../services/notificationService';
import { generateAndShareReceiptPDF } from '../../utils/exportUtils';
import { COLORS, RADIUS, SPACING } from '../../theme/theme';
import {
  Badge,
  Button,
  Card,
  ChipFilter,
  EmptyState,
  Input,
  ScreenHeader,
  SearchBar,
} from '../../components/UI';
import {
  formatCurrency,
  formatDate,
  generateReceiptNumber,
  getMonthKey,
  isOverdue,
} from '../../utils/format';

export default function PaymentsScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [payments, setPayments] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tenantId: '',
    month: getMonthKey(),
    totalDue: '',
    amountPaid: '',
    dueDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'UPI',
    notes: '',
  });

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.PAYMENTS, 'landlordId', user.uid, setPayments);
    const u2 = subscribeByField(COLLECTIONS.TENANTS, 'landlordId', user.uid, setTenants);
    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  const filtered = useMemo(() => {
    return payments
      .filter((p) => {
        if (filter === 'all') return true;
        if (filter === 'overdue') return isOverdue(p.dueDate, p.status);
        return p.status === filter;
      })
      .filter((p) =>
        `${p.tenantName} ${p.flatNumber} ${p.propertyName} ${p.month} ${p.receiptNumber}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) => (b.paidDate || '').localeCompare(a.paidDate || ''));
  }, [payments, search, filter]);

  const openAdd = () => {
    const first = tenants.find((t) => t.status !== 'moved_out');
    setForm({
      tenantId: first?.id || '',
      month: getMonthKey(),
      totalDue: first ? String(first.monthlyRent || '') : '',
      amountPaid: first ? String(first.monthlyRent || '') : '',
      dueDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'UPI',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const tenant = tenants.find((t) => t.id === form.tenantId);
    if (!tenant) {
      showAlert('Select Tenant', 'Please select a tenant first.');
      return;
    }
    const due = Number(form.totalDue) || 0;
    const paid = Number(form.amountPaid) || 0;
    const status = paid >= due && due > 0 ? 'paid' : paid > 0 ? 'partial' : 'pending';

    setSaving(true);
    try {
      const receiptNumber = generateReceiptNumber();
      const paymentDoc = {
        landlordId: user.uid,
        tenantId: tenant.id,
        tenantUserId: tenant.userId || '',
        tenantName: tenant.name,
        propertyId: tenant.propertyId || '',
        propertyName: tenant.propertyName || '',
        flatId: tenant.flatId || '',
        flatNumber: tenant.flatNumber || '',
        month: form.month,
        totalDue: due,
        amountPaid: paid,
        balance: Math.max(0, due - paid),
        status,
        dueDate: form.dueDate,
        paidDate: new Date().toISOString().slice(0, 10),
        paymentMethod: form.paymentMethod,
        receiptNumber,
        notes: form.notes.trim(),
      };
      const id = await createDocument(COLLECTIONS.PAYMENTS, paymentDoc);
      await createNotification({
        userId: user.uid,
        title: `Rent ${status.toUpperCase()}: ${tenant.name}`,
        message: `${formatCurrency(paid)} recorded for Flat ${tenant.flatNumber} (${form.month}).`,
        type: 'payment',
        relatedId: id,
      });
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        `Payment record for ${tenant.name} has been successfully saved.`
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save payment record.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendReminder = async (p) => {
    await scheduleRentReminder({
      title: `Rent Reminder: ${p.tenantName}`,
      body: `Pending ${formatCurrency((p.totalDue || 0) - (p.amountPaid || 0))} for Flat ${p.flatNumber} (${p.month}).`,
      secondsFromNow: 3,
    });
    await createNotification({
      userId: user.uid,
      title: `Reminder Sent to ${p.tenantName}`,
      message: `Rent reminder queued for Flat ${p.flatNumber} (${p.month}).`,
      type: 'reminder',
      relatedId: p.id,
    });
    showAlert('Reminder Scheduled', `Notification scheduled for ${p.tenantName}.`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Rent & Receipts"
        subtitle={`${filtered.length} payment records`}
        rightIcon="add"
        onRightPress={openAdd}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search tenant, month, receipt..." />
        <ChipFilter options={['all', 'paid', 'partial', 'pending', 'overdue']} selected={filter} onSelect={setFilter} />

        {filtered.length === 0 ? (
          <EmptyState
            icon="cash-outline"
            title="No Rent Records"
            subtitle="Record monthly rent, partial payments, and share PDF receipts."
            actionLabel="Record Payment"
            onAction={openAdd}
          />
        ) : (
          filtered.map((p) => {
            const overdue = isOverdue(p.dueDate, p.status);
            return (
              <Card key={p.id}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{p.tenantName}</Text>
                    <Text style={styles.sub}>
                      {p.propertyName} • Flat {p.flatNumber} • {p.month}
                    </Text>
                    <Text style={styles.receipt}>Receipt: {p.receiptNumber}</Text>
                  </View>
                  <Badge
                    label={overdue ? 'OVERDUE' : p.status}
                    tone={overdue ? 'danger' : p.status === 'paid' ? 'green' : p.status === 'partial' ? 'warning' : 'danger'}
                  />
                </View>

                <View style={styles.moneyRow}>
                  <Text style={styles.money}>Due: {formatCurrency(p.totalDue)}</Text>
                  <Text style={[styles.money, { color: COLORS.greenDark, fontWeight: '800' }]}>
                    Paid: {formatCurrency(p.amountPaid)}
                  </Text>
                  <Text style={styles.money}>
                    Bal: {formatCurrency(Math.max(0, (p.totalDue || 0) - (p.amountPaid || 0)))}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <Text style={styles.date}>{formatDate(p.paidDate)} • {p.paymentMethod}</Text>
                  <View style={styles.btnRow}>
                    {p.status !== 'paid' ? (
                      <TouchableOpacity onPress={() => handleSendReminder(p)} style={styles.iconBtn}>
                        <Ionicons name="alarm-outline" size={18} color="#B45309" />
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => generateAndShareReceiptPDF(p, profile?.name || 'Landlord')}
                      style={[styles.iconBtn, { backgroundColor: COLORS.greenSoft }]}
                    >
                      <Ionicons name="download-outline" size={18} color={COLORS.greenDark} />
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Record Rent Payment</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.lbl}>Select Tenant</Text>
              <ChipFilter
                options={tenants.map((t) => ({
                  label: `${t.name} (${t.flatNumber || '—'})`,
                  value: t.id,
                }))}
                selected={form.tenantId}
                onSelect={(v) => {
                  const t = tenants.find((x) => x.id === v);
                  setForm({
                    ...form,
                    tenantId: v,
                    totalDue: t ? String(t.monthlyRent || '') : form.totalDue,
                    amountPaid: t ? String(t.monthlyRent || '') : form.amountPaid,
                  });
                }}
              />
              <Input label="Rent Month (YYYY-MM)" value={form.month} onChangeText={(v) => setForm({ ...form, month: v })} />
              <Input label="Total Rent Due (₹)" value={form.totalDue} onChangeText={(v) => setForm({ ...form, totalDue: v })} keyboardType="numeric" />
              <Input label="Amount Paid (₹) — Supports Partial" value={form.amountPaid} onChangeText={(v) => setForm({ ...form, amountPaid: v })} keyboardType="numeric" />
              <Input label="Due Date (YYYY-MM-DD)" value={form.dueDate} onChangeText={(v) => setForm({ ...form, dueDate: v })} />
              <Text style={styles.lbl}>Payment Method</Text>
              <ChipFilter options={['UPI', 'Bank Transfer', 'Cash', 'Cheque']} selected={form.paymentMethod} onSelect={(v) => setForm({ ...form, paymentMethod: v })} />
              <Input label="Notes" value={form.notes} onChangeText={(v) => setForm({ ...form, notes: v })} multiline placeholder="Optional reference ID or note" />
              <View style={styles.modalBtns}>
                <Button title="Cancel" variant="soft" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
                <Button title="Save Payment" onPress={handleSave} loading={saving} style={{ flex: 1 }} />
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
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  receipt: { fontSize: 11, color: COLORS.textLight, marginTop: 4 },
  moneyRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, backgroundColor: COLORS.surfaceAlt, padding: 10, borderRadius: 10 },
  money: { fontSize: 12, fontWeight: '600', color: COLORS.navy },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  date: { fontSize: 12, color: COLORS.textMuted },
  btnRow: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: COLORS.warningSoft, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '88%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
