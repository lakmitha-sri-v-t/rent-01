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

export default function PropertiesScreen({ navigation }) {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    address: '',
    city: '',
    type: 'Apartment',
    totalFlats: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    return subscribeByField(COLLECTIONS.PROPERTIES, 'landlordId', user.uid, setProperties);
  }, [user?.uid]);

  const filtered = useMemo(() => {
    return properties
      .filter((p) => (typeFilter === 'all' ? true : p.type === typeFilter))
      .filter((p) =>
        `${p.name} ${p.address} ${p.city}`.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [properties, search, typeFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', address: '', city: '', type: 'Apartment', totalFlats: '', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (prop) => {
    setEditing(prop);
    setForm({
      name: prop.name || '',
      address: prop.address || '',
      city: prop.city || '',
      type: prop.type || 'Apartment',
      totalFlats: String(prop.totalFlats || ''),
      notes: prop.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.address.trim()) {
      showAlert('Validation', 'Property name and address are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        totalFlats: Number(form.totalFlats) || 0,
        landlordId: user.uid,
      };
      if (editing) {
        await updateDocument(COLLECTIONS.PROPERTIES, editing.id, payload);
      } else {
        await createDocument(COLLECTIONS.PROPERTIES, payload);
      }
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        `Property "${payload.name}" has been successfully saved.`
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save property details.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (prop) => {
    showAlert('Delete Property', `Delete "${prop.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDocument(COLLECTIONS.PROPERTIES, prop.id);
          } catch (err) {
            showAlert('Error', err.message || 'Could not delete property.');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Properties"
        subtitle={`${properties.length} properties managed`}
        rightIcon="add"
        onRightPress={openAdd}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search property or city..." />
        <ChipFilter
          options={['all', 'Apartment', 'House', 'Commercial']}
          selected={typeFilter}
          onSelect={setTypeFilter}
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon="business-outline"
            title="No Properties Found"
            subtitle="Add your first rental building or house to get started."
            actionLabel="Add Property"
            onAction={openAdd}
          />
        ) : (
          filtered.map((p) => (
            <Card key={p.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{p.name}</Text>
                  <Text style={styles.sub}>
                    {p.address}
                    {p.city ? `, ${p.city}` : ''}
                  </Text>
                </View>
                <Badge label={p.type || 'Apartment'} tone="navy" />
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.meta}>Total Flats: {p.totalFlats || 0}</Text>
                <View style={styles.actions}>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('Flats', { propertyId: p.id })}
                    style={styles.actionBtn}
                  >
                    <Ionicons name="grid-outline" size={18} color={COLORS.greenDark} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openEdit(p)} style={styles.actionBtn}>
                    <Ionicons name="create-outline" size={18} color={COLORS.navy} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(p)} style={styles.actionBtn}>
                    <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{editing ? 'Edit Property' : 'Add Property'}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Input label="Property Name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="Greenwood Residency" />
              <Input label="Address" value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} placeholder="12 MG Road" />
              <Input label="City" value={form.city} onChangeText={(v) => setForm({ ...form, city: v })} placeholder="Bengaluru" />
              <Text style={styles.lbl}>Property Type</Text>
              <ChipFilter
                options={['Apartment', 'House', 'Commercial']}
                selected={form.type}
                onSelect={(v) => setForm({ ...form, type: v })}
              />
              <Input label="Total Flats" value={form.totalFlats} onChangeText={(v) => setForm({ ...form, totalFlats: v })} keyboardType="numeric" placeholder="12" />
              <Input label="Notes" value={form.notes} onChangeText={(v) => setForm({ ...form, notes: v })} multiline placeholder="Optional details..." />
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  sub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  meta: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  actions: { flexDirection: 'row', gap: 10 },
  actionBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '88%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
