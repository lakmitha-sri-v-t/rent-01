import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../theme/theme';
import { Button, Input } from '../../components/UI';
import { showAlert } from '../../utils/alerts';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('landlord');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      showAlert('Invalid details', 'Enter name, valid email, and password (6+ characters).');
      return;
    }
    setLoading(true);
    try {
      await register({ name, email, password, phone, role });
    } catch (err) {
      showAlert('Registration failed', err.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          <Text style={styles.backText}>Back to Login</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Create RentRoost Account</Text>
        <Text style={styles.sub}>Choose your role to get started</Text>

        <View style={styles.roleRow}>
          {[
            { key: 'landlord', label: 'Landlord', icon: 'business-outline' },
            { key: 'tenant', label: 'Tenant', icon: 'person-outline' },
          ].map((r) => (
            <TouchableOpacity
              key={r.key}
              onPress={() => setRole(r.key)}
              style={[styles.roleCard, role === r.key && styles.roleActive]}
            >
              <Ionicons
                name={r.icon}
                size={24}
                color={role === r.key ? COLORS.white : COLORS.navy}
              />
              <Text style={[styles.roleText, role === r.key && { color: COLORS.white }]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.card}>
          <Input label="Full Name" value={name} onChangeText={setName} placeholder="John Doe" icon="person-outline" />
          <Input label="Email Address" value={email} onChangeText={setEmail} placeholder="you@example.com" icon="mail-outline" keyboardType="email-address" />
          <Input label="Phone Number" value={phone} onChangeText={setPhone} placeholder="+91 9876543210" icon="call-outline" keyboardType="phone-pad" />
          <Input label="Password" value={password} onChangeText={setPassword} placeholder="Min 6 characters" icon="lock-closed-outline" secureTextEntry />

          <Button title="Create Account" icon="person-add-outline" onPress={handleRegister} loading={loading} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    padding: SPACING.xxl,
    paddingTop: 56,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.navy,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.navy,
  },
  sub: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 18,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  roleCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  roleActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  roleText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
