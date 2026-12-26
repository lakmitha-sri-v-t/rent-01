import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { COLLECTIONS, subscribeByField } from '../../services/firestoreService';
import { COLORS, SPACING } from '../../theme/theme';
import { Badge, Card, EmptyState, ScreenHeader, SearchBar } from '../../components/UI';
import { formatCurrency } from '../../utils/format';

export default function GlobalSearchScreen({ navigation }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [properties, setProperties] = useState([]);
  const [flats, setFlats] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;
    const u = [
      subscribeByField(COLLECTIONS.PROPERTIES, 'landlordId', user.uid, setProperties),
      subscribeByField(COLLECTIONS.FLATS, 'landlordId', user.uid, setFlats),
      subscribeByField(COLLECTIONS.TENANTS, 'landlordId', user.uid, setTenants),
      subscribeByField(COLLECTIONS.PAYMENTS, 'landlordId', user.uid, setPayments),
    ];
    return () => u.forEach((fn) => fn());
  }, [user?.uid]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items = [];
    properties.forEach((p) => {
      if (`${p.name} ${p.address} ${p.city}`.toLowerCase().includes(q)) {
        items.push({ id: `p-${p.id}`, type: 'Property', title: p.name, sub: `${p.address} ${p.city}`, screen: 'Properties' });
      }
    });
    flats.forEach((f) => {
      if (`${f.flatNumber} ${f.propertyName} ${f.tenantName || ''}`.toLowerCase().includes(q)) {
        items.push({ id: `f-${f.id}`, type: 'Flat', title: `Flat ${f.flatNumber}`, sub: `${f.propertyName} • ${f.status}`, screen: 'Flats' });
      }
    });
    tenants.forEach((t) => {
      if (`${t.name} ${t.phone} ${t.email}`.toLowerCase().includes(q)) {
        items.push({ id: `t-${t.id}`, type: 'Tenant', title: t.name, sub: `${t.phone} • Flat ${t.flatNumber || '—'}`, screen: 'Tenants' });
      }
    });
    payments.forEach((p) => {
      if (`${p.tenantName} ${p.receiptNumber} ${p.month}`.toLowerCase().includes(q)) {
        items.push({ id: `pay-${p.id}`, type: 'Payment', title: `${p.tenantName} (${p.month})`, sub: `${formatCurrency(p.amountPaid)} • ${p.receiptNumber}`, screen: 'Payments' });
      }
    });
    return items;
  }, [query, properties, flats, tenants, payments]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader title="Global Search" subtitle="Search across all modules" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search properties, flats, tenants, receipts..." />
        {results.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title={query ? 'No Matches Found' : 'Start Typing to Search'}
            subtitle="Instantly find properties, flats, tenants, and payment records."
          />
        ) : (
          results.map((r) => (
            <Card key={r.id} onPress={() => navigation.navigate(r.screen)}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{r.title}</Text>
                  <Text style={styles.sub}>{r.sub}</Text>
                </View>
                <Badge label={r.type} tone={r.type === 'Payment' ? 'green' : 'navy'} />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, paddingBottom: 40 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});
