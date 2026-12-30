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
  SearchBar,
} from '../../components/UI';
import { formatCurrency, formatDate } from '../../utils/format';

export default function TenantsScreen({ navigation }) {
  const { user } = useAuth();
  const [tenants, setTenants] = useState([]);
  const [flats, setFlats] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    idProof: '',
    flatId: '',
    moveInDate: new Date().toISOString().slice(0, 10),
    monthlyRent: '',
    depositAmount: '',
  });

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.TENANTS, 'landlordId', user.uid, setTenants);
    const u2 = subscribeByField(COLLECTIONS.FLATS, 'landlordId', user.uid, setFlats);
    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  const filtered = useMemo(() => {
    return tenants
      .filter((t) => (statusFilter === 'all' ? true : (t.status || 'active') === statusFilter))
      .filter((t) =>
        `${t.name} ${t.phone} ${t.email} ${t.flatNumber || ''} ${t.propertyName || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [tenants, search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    const firstVacant = flats.find((f) => f.status !== 'occupied');
    setForm({
      name: '',
      email: '',
      phone: '',
      idProof: '',
      flatId: firstVacant?.id || '',
      moveInDate: new Date().toISOString().slice(0, 10),
      monthlyRent: firstVacant ? String(firstVacant.rentAmount || '') : '',
      depositAmount: firstVacant ? String(firstVacant.depositAmount || '') : '',
    });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      name: t.name || '',
      email: t.email || '',
      phone: t.phone || '',
      idProof: t.idProof || '',
      flatId: t.flatId || '',
      moveInDate: t.moveInDate || new Date().toISOString().slice(0, 10),
      monthlyRent: String(t.monthlyRent || ''),
      depositAmount: String(t.depositAmount || ''),
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      showAlert('Validation', 'Tenant name and phone number are required.');
      return;
    }
    const selectedFlat = flats.find((f) => f.id === form.flatId);
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        idProof: form.idProof.trim(),
        flatId: selectedFlat?.id || '',
        flatNumber: selectedFlat?.flatNumber || editing?.flatNumber || '',
        propertyId: selectedFlat?.propertyId || editing?.propertyId || '',
        propertyName: selectedFlat?.propertyName || editing?.propertyName || '',
        moveInDate: form.moveInDate,
        monthlyRent: Number(form.monthlyRent) || Number(selectedFlat?.rentAmount) || 0,
        depositAmount: Number(form.depositAmount) || Number(selectedFlat?.depositAmount) || 0,
        status: editing?.status || 'active',
        landlordId: user.uid,
      };
      if (editing) {
        await updateDocument(COLLECTIONS.TENANTS, editing.id, payload);
      } else {
        await createDocument(COLLECTIONS.TENANTS, payload);
      }
      if (selectedFlat) {
        try {
          await updateDocument(COLLECTIONS.FLATS, selectedFlat.id, {
            status: 'occupied',
            tenantName: payload.name,
          });
        } catch (flatErr) {
          console.warn('Could not mark flat occupied:', flatErr?.message || flatErr);
        }
      }
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        editing
          ? `${payload.name}'s details have been successfully saved.`
          : `${payload.name} has been successfully saved as a tenant.`
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save tenant details.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveOut = (tenant) => {
    showAlert('Move-Out Tenant', `Mark ${tenant.name} as moved out and free the flat?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm Move-Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateDocument(COLLECTIONS.TENANTS, tenant.id, {
              status: 'moved_out',
              moveOutDate: new Date().toISOString().slice(0, 10),
            });
            if (tenant.flatId) {
              await updateDocument(COLLECTIONS.FLATS, tenant.flatId, {
                status: 'vacant',
                tenantName: '',
              });
            }
          } catch (err) {
            showAlert('Error', err.message || 'Could not move out tenant.');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Tenants"
        subtitle={`${filtered.length} tenants`}
        rightIcon="person-add-outline"
        onRightPress={openAdd}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, phone, flat..." />
        <ChipFilter options={['active', 'moved_out', 'all']} selected={statusFilter} onSelect={setStatusFilter} />

        {filtered.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title="No Tenants Found"
            subtitle="Register tenants and assign them to flats with move-in dates."
            actionLabel="Add Tenant"
            onAction={openAdd}
          />
        ) : (
          filtered.map((t) => (
            <Card key={t.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{t.name}</Text>
                  <Text style={styles.sub}>{t.phone} {t.email ? `• ${t.email}` : ''}</Text>
                  <Text style={styles.meta}>
                    {t.propertyName ? `${t.propertyName} • ` : ''}Flat {t.flatNumber || 'Unassigned'}
                  </Text>
                </View>
                <Badge
                  label={t.status === 'moved_out' ? 'Moved Out' : 'Active'}
                  tone={t.status === 'moved_out' ? 'danger' : 'green'}
                />
              </View>

              <View style={styles.detailsRow}>
                <Text style={styles.detail}>Rent: {formatCurrency(t.monthlyRent)}</Text>
                <Text style={styles.detail}>Move-in: {formatDate(t.moveInDate)}</Text>
              </View>

              <View style={styles.actions}>
                {t.status !== 'moved_out' ? (
                  <TouchableOpacity onPress={() => handleMoveOut(t)} style={styles.moveOutBtn}>
                    <Text style={styles.moveOutTxt}>Move Out</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={() => openEdit(t)} style={styles.actionBtn}>
                  <Ionicons name="create-outline" size={18} color={COLORS.navy} />
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{editing ? 'Edit Tenant' : 'Register Tenant'}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Input label="Full Name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="Aarav Sharma" />
              <Input label="Phone Number" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} keyboardType="phone-pad" placeholder="+91 9876543210" />
              <Input label="Email" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} keyboardType="email-address" placeholder="tenant@email.com" />
              <Input label="ID Proof Number" value={form.idProof} onChangeText={(v) => setForm({ ...form, idProof: v })} placeholder="Aadhaar / PAN / Passport" />
              {flats.length > 0 ? (
                <>
                  <Text style={styles.lbl}>Assign Flat</Text>
                  <ChipFilter
                    options={flats.map((f) => ({
                      label: `${f.flatNumber} (${f.status})`,
                      value: f.id,
                    }))}
                    selected={form.flatId}
                    onSelect={(v) => {
                      const f = flats.find((x) => x.id === v);
                      setForm({
                        ...form,
                        flatId: v,
                        monthlyRent: f ? String(f.rentAmount || '') : form.monthlyRent,
                        depositAmount: f ? String(f.depositAmount || '') : form.depositAmount,
                      });
                    }}
                  />
                </>
              ) : null}
              <Input label="Move-In Date (YYYY-MM-DD)" value={form.moveInDate} onChangeText={(v) => setForm({ ...form, moveInDate: v })} />
              <Input label="Monthly Rent (₹)" value={form.monthlyRent} onChangeText={(v) => setForm({ ...form, monthlyRent: v })} keyboardType="numeric" />
              <Input label="Security Deposit (₹)" value={form.depositAmount} onChangeText={(v) => setForm({ ...form, depositAmount: v })} keyboardType="numeric" />
              <View style={styles.modalBtns}>
                <Button title="Cancel" variant="soft" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
                <Button title={editing ? 'Update' : 'Save'} onPress={handleSave} loading={saving} style={{ flex: 1 }} />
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
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, fontWeight: '600' },
  detailsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  detail: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  moveOutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.dangerSoft },
  moveOutTxt: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  actionBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '88%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
