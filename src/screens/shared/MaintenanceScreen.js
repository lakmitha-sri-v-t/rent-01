import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';
import {
  COLLECTIONS,
  createDocument,
  createNotification,
  updateDocument,
  subscribeByField,
  uploadFileAsync,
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
import { formatDate } from '../../utils/format';

export default function MaintenanceScreen({ navigation }) {
  const { user, profile, isLandlord } = useAuth();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUri, setPhotoUri] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    flatNumber: '',
    assignedTo: '',
  });

  useEffect(() => {
    if (!user?.uid) return;
    const field = isLandlord ? 'landlordId' : 'tenantUserId';
    return subscribeByField(COLLECTIONS.MAINTENANCE, field, user.uid, setRequests);
  }, [user?.uid, isLandlord]);

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      showAlert('Validation', 'Please provide issue title and description.');
      return;
    }
    setSaving(true);
    try {
      let photoUrl = '';
      if (photoUri) {
        const path = `rentroost/maintenance/${user.uid}/${Date.now()}.jpg`;
        photoUrl = await uploadFileAsync(photoUri, path, 'image/jpeg');
      }
      const id = await createDocument(COLLECTIONS.MAINTENANCE, {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        flatNumber: form.flatNumber.trim(),
        assignedTo: form.assignedTo.trim(),
        photoUrl,
        status: 'open',
        tenantUserId: isLandlord ? '' : user.uid,
        tenantName: profile?.name || 'User',
        landlordId: isLandlord ? user.uid : profile?.landlordId || user.uid,
      });
      await createNotification({
        userId: user.uid,
        title: `Maintenance Logged: ${form.title.trim()}`,
        message: `Priority: ${form.priority.toUpperCase()} • Flat ${form.flatNumber || '—'}`,
        type: 'maintenance',
        relatedId: id,
      });
      setPhotoUri(null);
      setForm({ title: '', description: '', priority: 'medium', flatNumber: '', assignedTo: '' });
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        'Your maintenance request has been successfully saved.'
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save maintenance request.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (item, newStatus) => {
    try {
      await updateDocument(COLLECTIONS.MAINTENANCE, item.id, { status: newStatus });
    } catch (err) {
      showAlert('Error', err.message || 'Could not update maintenance request.');
    }
  };

  const filtered = requests.filter((r) => (filter === 'all' ? true : r.status === filter));

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Maintenance"
        subtitle={`${filtered.length} requests`}
        rightIcon="add"
        onRightPress={() => setModalOpen(true)}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <ChipFilter options={['all', 'open', 'in_progress', 'completed']} selected={filter} onSelect={setFilter} />

        {filtered.length === 0 ? (
          <EmptyState
            icon="construct-outline"
            title="No Maintenance Requests"
            subtitle="Submit repair requests with descriptions and photos."
            actionLabel="New Request"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          filtered.map((m) => (
            <Card key={m.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{m.title}</Text>
                  <Text style={styles.sub}>
                    {m.tenantName} {m.flatNumber ? `• Flat ${m.flatNumber}` : ''} • {formatDate(m.createdAt)}
                  </Text>
                </View>
                <Badge
                  label={m.status || 'open'}
                  tone={m.status === 'completed' ? 'green' : m.status === 'in_progress' ? 'info' : 'warning'}
                />
              </View>
              <Text style={styles.desc}>{m.description}</Text>
              {m.assignedTo ? <Text style={styles.meta}>Assigned to: {m.assignedTo}</Text> : null}
              {m.photoUrl ? (
                <Image source={{ uri: m.photoUrl }} style={styles.photo} resizeMode="cover" />
              ) : null}

              {isLandlord && m.status !== 'completed' ? (
                <View style={styles.statusBtns}>
                  {m.status === 'open' ? (
                    <Button
                      title="Start Work"
                      variant="navy"
                      onPress={() => updateStatus(m, 'in_progress')}
                      style={{ flex: 1, height: 38 }}
                    />
                  ) : null}
                  <Button
                    title="Mark Completed"
                    onPress={() => updateStatus(m, 'completed')}
                    style={{ flex: 1, height: 38 }}
                  />
                </View>
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>New Maintenance Request</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Input label="Issue Title" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="Leaking kitchen tap" />
              <Input label="Description" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} multiline placeholder="Describe the issue..." />
              <Input label="Flat Number" value={form.flatNumber} onChangeText={(v) => setForm({ ...form, flatNumber: v })} placeholder="A-101" />
              {isLandlord ? (
                <Input label="Assign Technician (optional)" value={form.assignedTo} onChangeText={(v) => setForm({ ...form, assignedTo: v })} placeholder="Plumber / Electrician name" />
              ) : null}
              <Text style={styles.lbl}>Priority</Text>
              <ChipFilter options={['low', 'medium', 'high']} selected={form.priority} onSelect={(v) => setForm({ ...form, priority: v })} />
              <Button
                title={photoUri ? 'Photo Attached ✓ (Change)' : 'Attach Photo'}
                icon="camera-outline"
                variant="outline"
                onPress={pickPhoto}
                style={{ marginBottom: 12 }}
              />
              <View style={styles.modalBtns}>
                <Button title="Cancel" variant="soft" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
                <Button title="Submit" onPress={handleSubmit} loading={saving} style={{ flex: 1 }} />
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
  desc: { fontSize: 14, color: COLORS.textSecondary, marginTop: 8, lineHeight: 20 },
  meta: { fontSize: 12, color: COLORS.greenDark, fontWeight: '600', marginTop: 6 },
  photo: { width: '100%', height: 170, borderRadius: 12, marginTop: 10 },
  statusBtns: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '88%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
