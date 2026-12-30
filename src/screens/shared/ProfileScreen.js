import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';
import { COLORS, SPACING } from '../../theme/theme';
import { Badge, Button, Card, Input, ScreenHeader } from '../../components/UI';

export default function ProfileScreen({ navigation }) {
  const { user, profile, updateUserProfile, logout } = useAuth();
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile?.name || '');
    setPhone(profile?.phone || '');
    setAddress(profile?.address || '');
    setCity(profile?.city || '');
  }, [profile]);

  const handleSave = async () => {
    if (!name.trim()) {
      showAlert('Validation', 'Name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
      });
      showAlert('Successfully Saved', 'Your profile details have been successfully saved.');
    } catch (err) {
      showAlert('Error', err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    showAlert('Log Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenHeader
        title="My Profile"
        subtitle={user?.email}
        onBack={navigation.canGoBack() ? () => navigation.goBack() : null}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.avatarCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={36} color={COLORS.white} />
          </View>
          <Text style={styles.name}>{profile?.name || 'User'}</Text>
          <Badge label={(profile?.role || 'landlord').toUpperCase()} tone="green" />
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <Input label="Full Name" value={name} onChangeText={setName} icon="person-outline" />
          <Input label="Email" value={user?.email || ''} editable={false} icon="mail-outline" />
          <Input label="Phone" value={phone} onChangeText={setPhone} icon="call-outline" keyboardType="phone-pad" />
          <Input label="Address" value={address} onChangeText={setAddress} icon="location-outline" />
          <Input label="City" value={city} onChangeText={setCity} icon="business-outline" />
          <Button title="Save Changes" icon="save-outline" onPress={handleSave} loading={saving} />
        </Card>

        <Button
          title="Log Out"
          icon="log-out-outline"
          variant="danger"
          onPress={handleLogout}
          style={{ marginTop: 4 }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, paddingBottom: 40 },
  avatarCard: { alignItems: 'center', paddingVertical: 24 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.navy, marginBottom: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.navy, marginBottom: 14 },
});
