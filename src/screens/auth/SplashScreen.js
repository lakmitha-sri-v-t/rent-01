import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../theme/theme';

export default function SplashScreen({ onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onFinish) onFinish();
    }, 1800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <LinearGradient colors={[COLORS.navy, COLORS.navyMid, '#092B3E']} style={styles.container}>
      <View style={styles.logoWrap}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={48} color={COLORS.green} />
        </View>
        <Text style={styles.brand}>
          Rent<Text style={{ color: COLORS.green }}>Roost</Text>
        </Text>
        <Text style={styles.tagline}>Smart Rentals. Effortless Living.</Text>
      </View>
      <View style={styles.footer}>
        <ActivityIndicator color={COLORS.green} size="small" />
        <Text style={styles.loadingText}>Preparing your workspace...</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoWrap: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2,
    borderColor: 'rgba(16,185,129,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  brand: {
    fontSize: 40,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 15,
    color: '#CBD5E1',
    marginTop: 8,
    letterSpacing: 0.4,
  },
  footer: {
    position: 'absolute',
    bottom: 56,
    alignItems: 'center',
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 10,
  },
});
