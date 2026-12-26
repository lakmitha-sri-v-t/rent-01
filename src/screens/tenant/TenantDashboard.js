import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLLECTIONS, subscribeByField } from '../../services/firestoreService';
import { generateAndShareReceiptPDF } from '../../utils/exportUtils';
import { COLORS, RADIUS, SPACING } from '../../theme/theme';
import { Badge, Button, Card, StatCard } from '../../components/UI';
import { formatCurrency, formatDate } from '../../utils/format';

export default function TenantDashboard({ navigation }) {
  const { user, profile } = useAuth();
  const [payments, setPayments] = useState([]);
  const [agreements, setAgreements] = useState([]);
  const [maintenance, setMaintenance] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.PAYMENTS, 'tenantUserId', user.uid, setPayments);
    const u2 = subscribeByField(COLLECTIONS.AGREEMENTS, 'tenantUserId', user.uid, setAgreements);
    const u3 = subscribeByField(COLLECTIONS.MAINTENANCE, 'tenantUserId', user.uid, setMaintenance);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [user?.uid]);

  const totalPaid = payments.reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
  const openRepairs = maintenance.filter((m) => m.status !== 'completed').length;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <LinearGradient colors={[COLORS.navy, COLORS.navyMid]} style={styles.hero}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.greeting}>Tenant Portal</Text>
            <Text style={styles.name}>{profile?.name || 'Tenant'}</Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.iconBtn}
          >
            <Ionicons name="notifications-outline" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statsRow}>
          <StatCard label="Total Rent Paid" value={formatCurrency(totalPaid)} icon="cash-outline" color={COLORS.greenDark} bg={COLORS.greenSoft} />
          <StatCard label="Open Requests" value={String(openRepairs)} icon="construct-outline" color="#B45309" bg={COLORS.warningSoft} />
        </View>

        <Button
          title="Raise Maintenance Request"
          icon="construct-outline"
          onPress={() => navigation.navigate('Maintenance')}
          style={{ marginBottom: 18 }}
        />

        <Text style={styles.sectionTitle}>My Rent Receipts</Text>
        {payments.length === 0 ? (
          <Card><Text style={styles.muted}>No rent receipts linked to your account yet.</Text></Card>
        ) : (
          payments.map((p) => (
            <Card key={p.id}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.title}>{p.month} • Flat {p.flatNumber}</Text>
                  <Text style={styles.sub}>{formatCurrency(p.amountPaid)} • {formatDate(p.paidDate)}</Text>
                </View>
                <TouchableOpacity onPress={() => generateAndShareReceiptPDF(p)} style={styles.dlBtn}>
                  <Ionicons name="download-outline" size={18} color={COLORS.greenDark} />
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}

        <Text style={styles.sectionTitle}>My Agreements</Text>
        {agreements.length === 0 ? (
          <Card><Text style={styles.muted}>No rental agreements uploaded yet.</Text></Card>
        ) : (
          agreements.map((a) => (
            <Card key={a.id}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.title}>Flat {a.flatNumber}</Text>
                  <Text style={styles.sub}>Expires: {formatDate(a.expiryDate)}</Text>
                </View>
                <Badge label="Active" tone="green" />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: 50, paddingHorizontal: SPACING.lg, paddingBottom: 24 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: '#CBD5E1', fontSize: 13 },
  name: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  content: { padding: SPACING.lg, paddingBottom: 32 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy, marginBottom: 8, marginTop: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  muted: { color: COLORS.textMuted, textAlign: 'center' },
  dlBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.greenSoft, alignItems: 'center', justifyContent: 'center' },
});
