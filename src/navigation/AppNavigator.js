import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/theme';

import SplashScreen from '../screens/auth/SplashScreen';
import OnboardingScreen from '../screens/auth/OnboardingScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

import LandlordDashboard from '../screens/landlord/LandlordDashboard';
import PropertiesScreen from '../screens/landlord/PropertiesScreen';
import FlatsScreen from '../screens/landlord/FlatsScreen';
import TenantsScreen from '../screens/landlord/TenantsScreen';
import PaymentsScreen from '../screens/landlord/PaymentsScreen';
import DepositsScreen from '../screens/landlord/DepositsScreen';
import AgreementsScreen from '../screens/landlord/AgreementsScreen';
import ReportsScreen from '../screens/landlord/ReportsScreen';

import TenantDashboard from '../screens/tenant/TenantDashboard';
import MaintenanceScreen from '../screens/shared/MaintenanceScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';
import GlobalSearchScreen from '../screens/shared/GlobalSearchScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function LandlordTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.greenDark,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
        },
        tabBarIcon: ({ color, size }) => {
          const map = {
            Home: 'home',
            PropertiesTab: 'business',
            PaymentsTab: 'cash',
            MaintenanceTab: 'construct',
            ProfileTab: 'person',
          };
          return <Ionicons name={map[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={LandlordDashboard} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="PropertiesTab" component={PropertiesScreen} options={{ title: 'Properties' }} />
      <Tab.Screen name="PaymentsTab" component={PaymentsScreen} options={{ title: 'Rent' }} />
      <Tab.Screen name="MaintenanceTab" component={MaintenanceScreen} options={{ title: 'Repairs' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function TenantTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.greenDark,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
        },
        tabBarIcon: ({ color, size }) => {
          const map = {
            TenantHome: 'home',
            TenantMaintenance: 'construct',
            TenantNotifications: 'notifications',
            TenantProfile: 'person',
          };
          return <Ionicons name={map[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="TenantHome" component={TenantDashboard} options={{ title: 'Home' }} />
      <Tab.Screen name="TenantMaintenance" component={MaintenanceScreen} options={{ title: 'Repairs' }} />
      <Tab.Screen name="TenantNotifications" component={NotificationsScreen} options={{ title: 'Alerts' }} />
      <Tab.Screen name="TenantProfile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading, isLandlord } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [onboarded, setOnboarded] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem('rr_onboarded').then((val) => {
      setOnboarded(val === 'true');
    });
  }, []);

  if (showSplash || loading || onboarded === null) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (!onboarded && !user) {
    return <OnboardingScreen onDone={() => setOnboarded(true)} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        ) : isLandlord ? (
          <>
            <Stack.Screen name="LandlordTabs" component={LandlordTabs} />
            <Stack.Screen name="Properties" component={PropertiesScreen} />
            <Stack.Screen name="Flats" component={FlatsScreen} />
            <Stack.Screen name="Tenants" component={TenantsScreen} />
            <Stack.Screen name="Payments" component={PaymentsScreen} />
            <Stack.Screen name="Deposits" component={DepositsScreen} />
            <Stack.Screen name="Agreements" component={AgreementsScreen} />
            <Stack.Screen name="Maintenance" component={MaintenanceScreen} />
            <Stack.Screen name="Reports" component={ReportsScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="GlobalSearch" component={GlobalSearchScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="TenantTabs" component={TenantTabs} />
            <Stack.Screen name="Maintenance" component={MaintenanceScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
