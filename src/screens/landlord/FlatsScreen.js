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
  deleteDocument,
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
import { formatCurrency } from '../../utils/format';

export default function FlatsScreen({ navigation, route }) {
  const { user } = useAuth();
  const initialPropId = route?.params?.propertyId || '';
  const [properties, setProperties] = useState([]);
  const [flats, setFlats] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    propertyId: initialPropId,
    flatNumber: '',
    floor: '',
    bedrooms: '2BHK',
    rentAmount: '',
    depositAmount: '',
    status: 'vacant',
  });

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.PROPERTIES, 'landlordId', user.uid, setProperties);
    const u2 = subscribeByField(COLLECTIONS.FLATS, 'landlordId', user.uid, setFlats);
    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  const filtered = useMemo(() => {
    return flats
      .filter((f) => (initialPropId ? f.propertyId === initialPropId : true))
      .filter((f) => (statusFilter === 'all' ? true : f.status === statusFilter))
      .filter((f) =>
        `${f.flatNumber} ${f.propertyName} ${f.tenantName || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) => (a.flatNumber || '').localeCompare(b.flatNumber || ''));
  }, [flats, initialPropId, statusFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      propertyId: initialPropId || properties[0]?.id || '',
      flatNumber: '',
      floor: '',
      bedrooms: '2BHK',
      rentAmount: '',
      depositAmount: '',
      status: 'vacant',
    });
    setModalOpen(true);
  };

  const openEdit = (flat) => {
    setEditing(flat);
    setForm({
      propertyId: flat.propertyId || '',
      flatNumber: flat.flatNumber || '',
      floor: String(flat.floor || ''),
      bedrooms: flat.bedrooms || '2BHK',
      rentAmount: String(flat.rentAmount || ''),
      depositAmount: String(flat.depositAmount || ''),
      status: flat.status || 'vacant',
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.flatNumber.trim() || !form.rentAmount) {
      showAlert('Validation', 'Flat number and monthly rent are required.');
      return;
    }
    const prop = properties.find((p) => p.id === form.propertyId);
    setSaving(true);
    try {
      const payload = {
        ...form,
        flatNumber: form.flatNumber.trim(),
        propertyName: prop?.name || 'Unassigned Property',
        rentAmount: Number(form.rentAmount) || 0,
        depositAmount: Number(form.depositAmount) || 0,
        landlordId: user.uid,
      };
      if (editing) {
        await updateDocument(COLLECTIONS.FLATS, editing.id, payload);
      } else {
        await createDocument(COLLECTIONS.FLATS, payload);
      }
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        `Flat ${payload.flatNumber} has been successfully saved.`
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save flat details.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (flat) => {
    showAlert('Delete Flat', `Delete Flat ${flat.flatNumber}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDocument(COLLECTIONS.FLATS, flat.id);
          } catch (err) {
            showAlert('Error', err.message || 'Could not delete flat.');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Flats Management"
        subtitle={`${filtered.length} units`}
        rightIcon="add"
        onRightPress={openAdd}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search flat number or tenant..." />
        <ChipFilter options={['all', 'occupied', 'vacant']} selected={statusFilter} onSelect={setStatusFilter} />

        {filtered.length === 0 ? (
          <EmptyState
            icon="grid-outline"
            title="No Flats Added"
            subtitle="Add flat numbers, monthly rent, deposits, and occupancy status."
            actionLabel="Add Flat"
            onAction={openAdd}
          />
        ) : (
          filtered.map((f) => (
            <Card key={f.id}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.title}>Flat {f.flatNumber}</Text>
                  <Text style={styles.sub}>
                    {f.propertyName} • {f.bedrooms} {f.floor ? `• Floor ${f.floor}` : ''}
                  </Text>
                </View>
                <Badge label={f.status || 'vacant'} tone={f.status === 'occupied' ? 'green' : 'warning'} />
              </View>

              <View style={styles.moneyRow}>
                <Text style={styles.money}>Rent: <Text style={styles.moneyBold}>{formatCurrency(f.rentAmount)}</Text></Text>
                <Text style={styles.money}>Deposit: <Text style={styles.moneyBold}>{formatCurrency(f.depositAmount)}</Text></Text>
              </View>

              {f.tenantName ? (
                <Text style={styles.tenant}>Tenant: {f.tenantName}</Text>
              ) : null}

              <View style={styles.actions}>
                <TouchableOpacity onPress={() => openEdit(f)} style={styles.actionBtn}>
                  <Ionicons name="create-outline" size={18} color={COLORS.navy} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(f)} style={styles.actionBtn}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{editing ? 'Edit Flat' : 'Add Flat'}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {properties.length > 0 ? (
                <>
                  <Text style={styles.lbl}>Select Property</Text>
                  <ChipFilter
                    options={properties.map((p) => ({ label: p.name, value: p.id }))}
                    selected={form.propertyId}
                    onSelect={(v) => setForm({ ...form, propertyId: v })}
                  />
                </>
              ) : null}
              <Input label="Flat Number" value={form.flatNumber} onChangeText={(v) => setForm({ ...form, flatNumber: v })} placeholder="A-101" />
              <Input label="Floor" value={form.floor} onChangeText={(v) => setForm({ ...form, floor: v })} placeholder="1" keyboardType="numeric" />
              <Input label="Configuration" value={form.bedrooms} onChangeText={(v) => setForm({ ...form, bedrooms: v })} placeholder="2BHK" />
              <Input label="Monthly Rent (₹)" value={form.rentAmount} onChangeText={(v) => setForm({ ...form, rentAmount: v })} keyboardType="numeric" placeholder="15000" />
              <Input label="Security Deposit (₹)" value={form.depositAmount} onChangeText={(v) => setForm({ ...form, depositAmount: v })} keyboardType="numeric" placeholder="50000" />
              <Text style={styles.lbl}>Occupancy Status</Text>
              <ChipFilter options={['vacant', 'occupied']} selected={form.status} onSelect={(v) => setForm({ ...form, status: v })} />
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
  moneyRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  money: { fontSize: 13, color: COLORS.textSecondary },
  moneyBold: { fontWeight: '800', color: COLORS.navy },
  tenant: { fontSize: 13, color: COLORS.greenDark, fontWeight: '600', marginTop: 8 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  actionBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '88%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
