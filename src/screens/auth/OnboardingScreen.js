import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../theme/theme';
import { Button } from '../../components/UI';

const SLIDES = [
  {
    icon: 'business',
    title: 'Manage Properties & Flats',
    desc: 'Organize buildings, flat numbers, monthly rents, security deposits, and live occupancy status in one clean dashboard.',
  },
  {
    icon: 'cash',
    title: 'Track Rent & PDF Receipts',
    desc: 'Record full or partial payments, automate overdue reminders, and generate downloadable PDF rent receipts instantly.',
  },
  {
    icon: 'construct',
    title: 'Maintenance & Agreements',
    desc: 'Let tenants raise repair requests with photos, store rental agreements with expiry alerts, and export financial reports.',
  },
];

export default function OnboardingScreen({ onDone }) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const finish = async () => {
    await AsyncStorage.setItem('rr_onboarded', 'true');
    if (onDone) onDone();
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>
          Rent<Text style={{ color: COLORS.green }}>Roost</Text>
        </Text>
        <TouchableOpacity onPress={finish}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.center}>
        <View style={styles.illustration}>
          <Ionicons name={slide.icon} size={64} color={COLORS.green} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.desc}>{slide.desc}</Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button
          title={isLast ? 'Get Started' : 'Next'}
          icon={isLast ? 'checkmark-circle' : 'arrow-forward'}
          onPress={() => (isLast ? finish() : setIndex(index + 1))}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.xxl,
    paddingTop: 56,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.navy,
  },
  skip: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  illustration: {
    width: 150,
    height: 150,
    borderRadius: 40,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.navy,
    textAlign: 'center',
  },
  desc: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 12,
  },
  bottom: {
    gap: 20,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.borderStrong,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.green,
  },
});
