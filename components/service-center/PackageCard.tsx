import React, { memo, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ServicePackageDTO } from '../../services/serviceCenterService';
import { getServedLabel } from '../home/ServicePackageCard';

interface PackageCardProps {
  pkg: ServicePackageDTO;
  centerId: string;
  highlightPackageId?: string;
  onLayoutY?: (y: number) => void;
}

function PackageCard({ pkg, centerId, highlightPackageId, onLayoutY }: PackageCardProps) {
  const router = useRouter();
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const isHighlighted = !!highlightPackageId && (pkg.packageId === highlightPackageId || pkg.id === highlightPackageId);
  
  const price = typeof pkg.price === 'number' ? pkg.price : Number(pkg.basePrice || pkg.price) || 0;
  const durationInMins = (pkg as any).estimatedDurationMins || 60;
  const durationHours = Math.floor(durationInMins / 60);
  const durationText = durationHours > 0 ? `${durationHours} hrs` : `${durationInMins} mins`;

  const features = useMemo(() => {
    if (pkg.features && Array.isArray(pkg.features) && pkg.features.length > 0) return pkg.features;
    if (pkg.type && typeof pkg.type === 'string' && pkg.type.trim().length > 0) {
      if (pkg.type.includes(',') || pkg.type.includes(';')) {
        return pkg.type.split(/[,;]/).map(item => item.trim()).filter(item => item.length > 0);
      }
      return [pkg.type.trim()];
    }
    return [];
  }, [pkg.features, pkg.type]);

  const packagePlaceholder = 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?q=80&w=400&auto=format&fit=crop';

  return (
    <View 
      onLayout={(e) => onLayoutY?.(e.nativeEvent.layout.y)}
      style={[styles.pkgCard, isHighlighted && styles.pkgCardHighlighted]}
    >
      <View style={styles.pkgImageWrapper}>
        <Image 
          source={{ uri: pkg.imageUrl || packagePlaceholder }} 
          style={styles.pkgImage} 
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.6)']}
          style={styles.imageGradient}
        />
        <View style={styles.priceBadge}>
          <Text style={styles.priceBadgeText}>LKR {price.toLocaleString()}</Text>
        </View>
        <View style={styles.durationBadge}>
          <Ionicons name="time" size={12} color="#fff" />
          <Text style={styles.durationBadgeText}>{durationText}</Text>
        </View>
      </View>
      
      <View style={styles.pkgBody}>
        <Text style={styles.pkgName}>{pkg.name}</Text>
        <View style={styles.servedRow}>
          <Ionicons name="car-outline" size={13} color="#E84E0F" />
          <Text style={styles.servedText}>Served for: {getServedLabel(pkg.vehicleBrand, pkg.vehicleType)}</Text>
        </View>
        {!!pkg.description && (
          <Text style={styles.pkgSubtitle}>{pkg.description}</Text>
        )}

        <View style={styles.featuresList}>
          {features.slice(0, showAllFeatures ? features.length : 3).map((f, i) => (
            <View key={i} style={styles.featureItem}>
              <View style={styles.checkIcon}>
                <Ionicons name="checkmark-sharp" size={12} color="#FFF" />
              </View>
              <Text style={styles.featureText}>{f}</Text>
            </View>
          ))}
          
          {features.length > 3 && (
            <TouchableOpacity 
              style={styles.moreToggleBtn}
              onPress={() => setShowAllFeatures(!showAllFeatures)}
            >
              <Text style={styles.moreText}>
                {showAllFeatures ? 'Show less' : `+${features.length - 3} more features`}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity 
          onPress={() => router.push({ pathname: '/booking/create', params: { centerId, packageId: pkg.packageId || (pkg as any).id || '', packageName: pkg.name } })}
        >
          <LinearGradient
            colors={['#E84E0F', '#F97316']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bookBtn}
          >
            <Text style={styles.bookBtnText}>Select Package</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default memo(PackageCard);

const styles = StyleSheet.create({
  pkgCard: {
    width: '100%',
    maxWidth: 350,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  pkgCardHighlighted: {
    borderColor: '#E84E0F',
    borderWidth: 2,
    shadowColor: '#E84E0F',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  pkgImageWrapper: {
    position: 'relative',
    height: 110,
    width: '100%',
  },
  pkgImage: {
    width: '100%',
    height: '100%',
  },
  imageGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%',
  },
  priceBadge: {
    position: 'absolute',
    top: 10,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  priceBadgeText: {
    color: '#E84E0F',
    fontSize: 14,
    fontWeight: '800',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 8,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  durationBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  pkgBody: {
    padding: 14,
  },
  pkgName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
  },
  servedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 6,
  },
  servedText: {
    fontSize: 12,
    color: '#E84E0F',
    fontWeight: '700',
    marginLeft: 4,
  },
  pkgSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
    lineHeight: 16,
  },
  featuresList: {
    marginTop: 10,
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  moreToggleBtn: {
    marginTop: 2,
  },
  moreText: {
    fontSize: 12,
    color: '#E84E0F',
    fontWeight: '700',
  },
  bookBtn: {
    marginTop: 14,
    flexDirection: 'row',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
