import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLLECTIONS, subscribeByField } from '../../services/firestoreService';
import { COLORS, RADIUS, SHADOW, SPACING } from '../../theme/theme';
import { Badge, Card, StatCard } from '../../components/UI';
import { formatCurrency, isOverdue } from '../../utils/format';

export default function LandlordDashboard({ navigation }) {
  const { user, profile } = useAuth();
  const [properties, setProperties] = useState([]);
  const [flats, setFlats] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [payments, setPayments] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    const unsubs = [
      subscribeByField(COLLECTIONS.PROPERTIES, 'landlordId', user.uid, setProperties),
      subscribeByField(COLLECTIONS.FLATS, 'landlordId', user.uid, setFlats),
      subscribeByField(COLLECTIONS.TENANTS, 'landlordId', user.uid, setTenants),
      subscribeByField(COLLECTIONS.PAYMENTS, 'landlordId', user.uid, setPayments),
      subscribeByField(COLLECTIONS.MAINTENANCE, 'landlordId', user.uid, setMaintenance),
      subscribeByField(COLLECTIONS.NOTIFICATIONS, 'userId', user.uid, setNotifications),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, [user?.uid]);

  const collectedRent = payments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
  const pendingPayments = payments.reduce(
    (sum, p) => sum + Math.max(0, (Number(p.totalDue) || 0) - (Number(p.amountPaid) || 0)),
    0
  );
  const overdueCount = payments.filter((p) => isOverdue(p.dueDate, p.status)).length;
  const openMaintenance = maintenance.filter((m) => m.status !== 'completed' && m.status !== 'resolved').length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const occupiedFlats = flats.filter((f) => f.status === 'occupied').length;

  const quickActions = [
    { label: 'Properties', icon: 'business', screen: 'Properties', color: COLORS.navy },
    { label: 'Flats', icon: 'grid', screen: 'Flats', color: COLORS.info },
    { label: 'Tenants', icon: 'people', screen: 'Tenants', color: COLORS.greenDark },
    { label: 'Rent Track', icon: 'cash', screen: 'Payments', color: COLORS.green },
    { label: 'Deposits', icon: 'shield-checkmark', screen: 'Deposits', color: '#7C3AED' },
    { label: 'Agreements', icon: 'document-text', screen: 'Agreements', color: '#0891B2' },
    { label: 'Maintenance', icon: 'construct', screen: 'Maintenance', color: COLORS.warning },
    { label: 'Reports', icon: 'bar-chart', screen: 'Reports', color: COLORS.danger },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <LinearGradient colors={[COLORS.navy, COLORS.navyMid]} style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>{profile?.name || 'Landlord'}</Text>
          </View>
          <View style={styles.heroIcons}>
            <TouchableOpacity
              onPress={() => navigation.navigate('GlobalSearch')}
              style={styles.iconBtn}
            >
              <Ionicons name="search" size={20} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Notifications')}
              style={styles.iconBtn}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.white} />
              {unreadNotifs > 0 ? (
                <View style={styles.dot}>
                  <Text style={styles.dotTxt}>{unreadNotifs > 9 ? '9+' : unreadNotifs}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.summaryStrip}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>{formatCurrency(collectedRent)}</Text>
            <Text style={styles.summaryLbl}>Collected Rent</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: '#FCD34D' }]}>
              {formatCurrency(pendingPayments)}
            </Text>
            <Text style={styles.summaryLbl}>Pending Payments</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 500);
            }}
          />
        }
      >
        <View style={styles.statsRow}>
          <StatCard
            label="Properties"
            value={String(properties.length)}
            icon="business-outline"
            color={COLORS.navy}
            bg={COLORS.navySoft}
          />
          <StatCard
            label="Tenants"
            value={String(tenants.filter((t) => t.status !== 'moved_out').length)}
            icon="people-outline"
            color={COLORS.greenDark}
            bg={COLORS.greenSoft}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Occupancy"
            value={`${occupiedFlats}/${flats.length}`}
            icon="home-outline"
            color={COLORS.info}
            bg={COLORS.infoSoft}
          />
          <StatCard
            label="Open Repairs"
            value={String(openMaintenance)}
            icon="construct-outline"
            color="#B45309"
            bg={COLORS.warningSoft}
          />
        </View>

        {overdueCount > 0 ? (
          <Card
            style={styles.alertCard}
            onPress={() => navigation.navigate('Payments')}
          >
            <Ionicons name="warning" size={22} color={COLORS.danger} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.alertTitle}>{overdueCount} Overdue Payment(s)</Text>
              <Text style={styles.alertSub}>Tap to review and send reminders</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.danger} />
          </Card>
        ) : null}

        <Text style={styles.sectionTitle}>Quick Modules</Text>
        <View style={styles.grid}>
          {quickActions.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.gridItem}
              onPress={() => navigation.navigate(item.screen)}
            >
              <View style={[styles.gridIcon, { backgroundColor: `${item.color}18` }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <Text style={styles.gridLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Recent Payments</Text>
        {payments.length === 0 ? (
          <Card>
            <Text style={{ color: COLORS.textMuted, textAlign: 'center' }}>
              No payments recorded yet. Start by adding properties and tenants.
            </Text>
          </Card>
        ) : (
          payments.slice(0, 4).map((p) => (
            <Card key={p.id} onPress={() => navigation.navigate('Payments')}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.itemTitle}>{p.tenantName || 'Tenant'}</Text>
                  <Text style={styles.itemSub}>
                    {p.propertyName} • Flat {p.flatNumber} • {p.month}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.amount}>{formatCurrency(p.amountPaid)}</Text>
                  <Badge
                    label={p.status || 'pending'}
                    tone={p.status === 'paid' ? 'green' : p.status === 'partial' ? 'warning' : 'danger'}
                  />
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: 50, paddingHorizontal: SPACING.lg, paddingBottom: 22 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: '#CBD5E1', fontSize: 13 },
  name: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  heroIcons: { flexDirection: 'row', gap: 10 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  dotTxt: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  summaryStrip: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 18,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 10 },
  summaryVal: { fontSize: 20, fontWeight: '800', color: COLORS.greenLight },
  summaryLbl: { fontSize: 12, color: '#CBD5E1', marginTop: 2 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  alertTitle: { fontSize: 14, fontWeight: '800', color: COLORS.danger },
  alertSub: { fontSize: 12, color: '#991B1B' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy, marginTop: 8, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  gridItem: {
    width: '23%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    ...SHADOW.card,
  },
  gridIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  gridLabel: { fontSize: 11, fontWeight: '700', color: COLORS.navy, textAlign: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  itemSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '800', color: COLORS.greenDark, marginBottom: 4 },
});
