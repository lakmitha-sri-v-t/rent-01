import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  Linking,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';
import {
  COLLECTIONS,
  createDocument,
  createNotification,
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
import { daysUntil, formatDate } from '../../utils/format';

export default function AgreementsScreen({ navigation }) {
  const { user } = useAuth();
  const [agreements, setAgreements] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [form, setForm] = useState({
    tenantId: '',
    startDate: new Date().toISOString().slice(0, 10),
    expiryDate: '',
    notes: '',
  });

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.AGREEMENTS, 'landlordId', user.uid, setAgreements);
    const u2 = subscribeByField(COLLECTIONS.TENANTS, 'landlordId', user.uid, setTenants);
    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  const pickPdf = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets?.[0]) {
      setPdfFile(res.assets[0]);
    }
  };

  const handleSave = async () => {
    const tenant = tenants.find((t) => t.id === form.tenantId);
    if (!tenant || !form.expiryDate) {
      showAlert('Validation', 'Select a tenant and enter expiry date (YYYY-MM-DD).');
      return;
    }
    setSaving(true);
    try {
      let pdfUrl = '';
      if (pdfFile?.uri) {
        const path = `rentroost/agreements/${user.uid}/${Date.now()}_${pdfFile.name || 'agreement.pdf'}`;
        pdfUrl = await uploadFileAsync(pdfFile.uri, path, 'application/pdf');
      }
      const id = await createDocument(COLLECTIONS.AGREEMENTS, {
        landlordId: user.uid,
        tenantId: tenant.id,
        tenantUserId: tenant.userId || '',
        tenantName: tenant.name,
        flatNumber: tenant.flatNumber || '',
        propertyName: tenant.propertyName || '',
        startDate: form.startDate,
        expiryDate: form.expiryDate,
        pdfUrl,
        pdfName: pdfFile?.name || '',
        notes: form.notes.trim(),
      });
      await createNotification({
        userId: user.uid,
        title: `Agreement Saved: ${tenant.name}`,
        message: `Rental agreement for Flat ${tenant.flatNumber} expires on ${form.expiryDate}.`,
        type: 'agreement',
        relatedId: id,
      });
      setPdfFile(null);
      setModalOpen(false);
      showAlert(
        'Successfully Saved',
        `Rental agreement for ${tenant.name} has been successfully saved.`
      );
    } catch (err) {
      showAlert('Error', err.message || 'Could not save rental agreement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Rental Agreements"
        subtitle={`${agreements.length} agreements`}
        rightIcon="add"
        onRightPress={() => {
          setForm({
            tenantId: tenants[0]?.id || '',
            startDate: new Date().toISOString().slice(0, 10),
            expiryDate: '',
            notes: '',
          });
          setPdfFile(null);
          setModalOpen(true);
        }}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {agreements.length === 0 ? (
          <EmptyState
            icon="document-text-outline"
            title="No Agreements Yet"
            subtitle="Store tenant rental agreements with expiry dates and PDF uploads."
            actionLabel="Add Agreement"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          agreements.map((a) => {
            const left = daysUntil(a.expiryDate);
            const tone = left !== null && left < 0 ? 'danger' : left !== null && left <= 30 ? 'warning' : 'green';
            const label = left !== null && left < 0 ? 'Expired' : left !== null && left <= 30 ? `Expiring (${left}d)` : 'Active';
            return (
              <Card key={a.id}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.title}>{a.tenantName}</Text>
                    <Text style={styles.sub}>
                      {a.propertyName} • Flat {a.flatNumber}
                    </Text>
                  </View>
                  <Badge label={label} tone={tone} />
                </View>
                <Text style={styles.meta}>Start: {formatDate(a.startDate)}  •  Expiry: {formatDate(a.expiryDate)}</Text>
                {a.pdfUrl ? (
                  <Button
                    title={`View PDF (${a.pdfName || 'Agreement'})`}
                    icon="document-outline"
                    variant="outline"
                    onPress={() => Linking.openURL(a.pdfUrl)}
                    style={{ marginTop: 12, height: 40 }}
                  />
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add Rental Agreement</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.lbl}>Select Tenant</Text>
              <ChipFilter
                options={tenants.map((t) => ({ label: `${t.name} (${t.flatNumber || '—'})`, value: t.id }))}
                selected={form.tenantId}
                onSelect={(v) => setForm({ ...form, tenantId: v })}
              />
              <Input label="Start Date (YYYY-MM-DD)" value={form.startDate} onChangeText={(v) => setForm({ ...form, startDate: v })} />
              <Input label="Expiry Date (YYYY-MM-DD)" value={form.expiryDate} onChangeText={(v) => setForm({ ...form, expiryDate: v })} placeholder="2027-12-31" />
              <Button
                title={pdfFile ? `PDF Selected: ${pdfFile.name}` : 'Upload Agreement PDF'}
                icon="cloud-upload-outline"
                variant="outline"
                onPress={pickPdf}
                style={{ marginBottom: 12 }}
              />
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
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 10 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11,31,58,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.xl, maxHeight: '85%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
});
