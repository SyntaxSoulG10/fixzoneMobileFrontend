import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '../../context/auth_context';
import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';

export default function CustomDrawer(props: any) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout, user: authUser } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const displayName = authUser?.fullName || '';
  const displayPhone = authUser?.phone || '';
  const displayImage = authUser?.profilePictureUrl || null;

  const menuItems = [
    { label: 'Dash Board', icon: 'grid-outline', route: '/(tabs)' },
    { label: 'Book a service', icon: 'calendar-outline', route: '/(tabs)/book' },
    { label: 'History', icon: 'time-outline', route: '/(tabs)/history' },
    { label: 'Support', icon: 'headset-outline', route: '/support' },
    { label: 'Settings', icon: 'settings-outline', route: '/settings' },
    { label: 'About Us', icon: 'information-circle-outline', route: '/about' },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const navigateTo = (route: string) => {
    if (route === '/(tabs)') {
      router.replace('/(tabs)');
    } else {
      router.push(route as any);
    }
    props.navigation.closeDrawer();
  };

  return (
    <View style={styles.container}>
      {/* Profile Section */}
      <View style={styles.profileSection}>
        {displayImage ? (
          <Image source={{ uri: displayImage }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Ionicons name="person" size={50} color={colors.textSecondary} />
          </View>
        )}
        <Text style={styles.userName}>{displayName}</Text>
        <Text style={styles.userPhone}>{displayPhone}</Text>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigateTo('/profile')}
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
        >
          <Ionicons name="create-outline" size={14} color={colors.text} />
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>
      </View>

      {/* Menu Items */}
      <View style={styles.menuContainer}>
        {menuItems.map((item) => {
          const isActive = pathname === item.route || (item.route === '/(tabs)' && pathname === '/');
          return (
            <TouchableOpacity
              key={item.label}
              style={[styles.menuItem, isActive && styles.activeMenuItem]}
              onPress={() => navigateTo(item.route)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
            >
              <Ionicons 
                name={item.icon as any} 
                size={24} 
                color={isActive ? colors.primary : colors.text} 
              />
              <Text style={[styles.menuLabel, isActive && styles.activeMenuLabel]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Logout at Bottom */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} accessibilityRole="button">
        <Ionicons name="log-out-outline" size={24} color={colors.primary} />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = makeThemedStyles(({ colors }) => ({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    backgroundColor: colors.background,
  },
  profileSection: {
    marginBottom: 40,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: colors.divider,
  },
  avatarPlaceholder: {
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  userPhone: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
    color: colors.text,
  },
  menuContainer: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  activeMenuItem: {
    backgroundColor: colors.primarySoft,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 16,
  },
  activeMenuLabel: {
    color: colors.primary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    marginBottom: 20,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginLeft: 16,
  },
}));
