import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';
import { COLLECTIONS, subscribeByField, updateDocument } from '../../services/firestoreService';
import { COLORS, SPACING } from '../../theme/theme';
import { Card, EmptyState, ScreenHeader } from '../../components/UI';
import { formatDate } from '../../utils/format';

export default function NotificationsScreen({ navigation }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;
    return subscribeByField(COLLECTIONS.NOTIFICATIONS, 'userId', user.uid, (data) => {
      data.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setItems(data);
    });
  }, [user?.uid]);

  const markRead = async (item) => {
    if (!item.read) {
      try {
        await updateDocument(COLLECTIONS.NOTIFICATIONS, item.id, { read: true });
      } catch (err) {
        showAlert('Error', err.message || 'Could not update notification.');
      }
    }
  };

  const iconMap = {
    payment: 'cash',
    reminder: 'alarm',
    agreement: 'document-text',
    maintenance: 'construct',
    info: 'notifications',
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="Notifications"
        subtitle={`${items.filter((i) => !i.read).length} unread`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {items.length === 0 ? (
          <EmptyState
            icon="notifications-off-outline"
            title="All Caught Up"
            subtitle="Alerts for payments, agreements, and maintenance appear here."
          />
        ) : (
          items.map((n) => (
            <TouchableOpacity key={n.id} activeOpacity={0.85} onPress={() => markRead(n)}>
              <Card style={!n.read && styles.unread}>
                <View style={styles.row}>
                  <View style={styles.iconWrap}>
                    <Ionicons
                      name={iconMap[n.type] || 'notifications'}
                      size={20}
                      color={n.read ? COLORS.navy : COLORS.green}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{n.title}</Text>
                    <Text style={styles.msg}>{n.message}</Text>
                    <Text style={styles.date}>{formatDate(n.date)}</Text>
                  </View>
                  {!n.read ? <View style={styles.dot} /> : null}
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, paddingBottom: 40 },
  unread: { borderLeftWidth: 4, borderLeftColor: COLORS.green },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  msg: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  date: { fontSize: 11, color: COLORS.textLight, marginTop: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.green, marginTop: 4 },
});
