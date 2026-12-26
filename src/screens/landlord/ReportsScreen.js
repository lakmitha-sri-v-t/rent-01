import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { COLLECTIONS, subscribeByField } from '../../services/firestoreService';
import { exportCSV, exportReportPDF } from '../../utils/exportUtils';
import { COLORS, RADIUS, SPACING } from '../../theme/theme';
import { Button, Card, ChipFilter, ScreenHeader, StatCard } from '../../components/UI';
import { formatCurrency, getMonthLabel } from '../../utils/format';

export default function ReportsScreen({ navigation }) {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [period, setPeriod] = useState('monthly');

  useEffect(() => {
    if (!user?.uid) return;
    const u1 = subscribeByField(COLLECTIONS.PAYMENTS, 'landlordId', user.uid, setPayments);
    const u2 = subscribeByField(COLLECTIONS.EXPENSES, 'landlordId', user.uid, setExpenses);
    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  const totalIncome = payments.reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
  const totalPending = payments.reduce(
    (s, p) => s + Math.max(0, (Number(p.totalDue) || 0) - (Number(p.amountPaid) || 0)),
    0
  );
  const totalExpenses = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const netProfit = totalIncome - totalExpenses;

  const groupedData = useMemo(() => {
    const map = {};
    payments.forEach((p) => {
      const key =
        period === 'yearly'
          ? (p.month || '2026').slice(0, 4)
          : p.month || '2026-01';
      map[key] = (map[key] || 0) + (Number(p.amountPaid) || 0);
    });
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6);
  }, [payments, period]);

  const maxBar = Math.max(1, ...groupedData.map(([, v]) => v));

  const handleExportPDF = () => {
    exportReportPDF({
      title: `${period === 'yearly' ? 'Yearly' : 'Monthly'} Financial Report`,
      summaryRows: [
        { label: 'Total Collected', value: formatCurrency(totalIncome) },
        { label: 'Pending Rent', value: formatCurrency(totalPending) },
        { label: 'Expenses', value: formatCurrency(totalExpenses) },
        { label: 'Net Income', value: formatCurrency(netProfit) },
      ],
      tableHeaders: ['Receipt', 'Tenant', 'Flat', 'Month', 'Paid', 'Status'],
      tableRows: payments.map((p) => [
        p.receiptNumber || '',
        p.tenantName || '',
        p.flatNumber || '',
        p.month || '',
        formatCurrency(p.amountPaid),
        p.status || '',
      ]),
    });
  };

  const handleExportCSV = () => {
    exportCSV({
      filename: `rentroost_report_${period}.csv`,
      headers: ['Receipt', 'Tenant', 'Property', 'Flat', 'Month', 'Due', 'Paid', 'Status', 'Method'],
      rows: payments.map((p) => [
        p.receiptNumber || '',
        p.tenantName || '',
        p.propertyName || '',
        p.flatNumber || '',
        p.month || '',
        p.totalDue || 0,
        p.amountPaid || 0,
        p.status || '',
        p.paymentMethod || '',
      ]),
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Financial Reports"
        subtitle="Income, expenses & exports"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <ChipFilter options={['monthly', 'yearly']} selected={period} onSelect={setPeriod} />

        <View style={styles.statsRow}>
          <StatCard label="Collected" value={formatCurrency(totalIncome)} icon="trending-up" color={COLORS.greenDark} bg={COLORS.greenSoft} />
          <StatCard label="Pending" value={formatCurrency(totalPending)} icon="time-outline" color="#B45309" bg={COLORS.warningSoft} />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Expenses" value={formatCurrency(totalExpenses)} icon="trending-down" color={COLORS.danger} bg={COLORS.dangerSoft} />
          <StatCard label="Net Income" value={formatCurrency(netProfit)} icon="wallet-outline" color={COLORS.navy} bg={COLORS.navySoft} />
        </View>

        <Card>
          <Text style={styles.cardTitle}>
            {period === 'yearly' ? 'Yearly' : 'Monthly'} Rent Collection Chart
          </Text>
          {groupedData.length === 0 ? (
            <Text style={styles.muted}>Record payments to see collection charts.</Text>
          ) : (
            <View style={styles.chart}>
              {groupedData.map(([key, value]) => {
                const heightPct = Math.max(8, Math.round((value / maxBar) * 100));
                return (
                  <View key={key} style={styles.barCol}>
                    <Text style={styles.barVal}>₹{Math.round(value / 1000)}k</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { height: `${heightPct}%` }]} />
                    </View>
                    <Text style={styles.barLbl}>
                      {period === 'yearly' ? key : getMonthLabel(key).split(' ')[0]}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </Card>

        <View style={styles.exportRow}>
          <Button title="Export PDF" icon="document-outline" variant="navy" onPress={handleExportPDF} style={{ flex: 1 }} />
          <Button title="Export CSV" icon="grid-outline" onPress={handleExportCSV} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, paddingBottom: 40 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy, marginBottom: 16 },
  muted: { color: COLORS.textMuted, textAlign: 'center', paddingVertical: 20 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 170, paddingTop: 10 },
  barCol: { alignItems: 'center', flex: 1 },
  barVal: { fontSize: 10, fontWeight: '700', color: COLORS.navy, marginBottom: 4 },
  barTrack: { width: 26, height: 115, backgroundColor: COLORS.navySoft, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: COLORS.green, borderRadius: 8 },
  barLbl: { fontSize: 11, color: COLORS.textMuted, marginTop: 6, fontWeight: '600' },
  exportRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
