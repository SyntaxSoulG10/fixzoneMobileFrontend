import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AppInput from '../ui/AppInput';
import AppButton from '../ui/AppButton';
import AppDropdown from '../ui/AppDropdown';
import { useAuth } from '../../context/auth_context';
import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';
import { useCreateVehicle, useUpdateVehicle, useUserVehicles } from '../../hooks/useVehicleQueries';
import { VehicleResponse } from '../../services/vehicleService';
import { imageKitService } from '../../services/imageKitService';
import { showSuccess, showError } from '../../utils/feedback';
import {
  formatLicenseNumber,
  validateLicenseNumber,
  formatVehicleModel,
  validateVehicleModel,
} from '../../utils/vehicle_utils';
import { ALL_VEHICLE_TYPE_NAMES, getBrandsForVehicleType } from '../../constants/vehicle_data';

const vehicleTypes = [...ALL_VEHICLE_TYPE_NAMES, 'Others'];

/** Maps a stored vehicle type onto one of the dropdown options. */
function normalizeVehicleType(raw?: string): string {
  const exact = vehicleTypes.find(t => t.toLowerCase() === (raw || '').toLowerCase());
  if (exact) return exact;
  if (!raw) return 'Car';
  const vt = raw.toLowerCase();
  if (vt.includes('bike') || vt.includes('motor')) return 'Motorcycle / Bike';
  if (vt.includes('wheel') || vt.includes('tuk')) return 'Three-Wheeler';
  if (vt.includes('van')) return 'Van / Minivan';
  if (vt.includes('lorry') || vt.includes('truck')) return 'Lorry / Truck';
  if (vt.includes('scooter')) return 'Scooter';
  return 'Others';
}

const normalizePlate = (plate: string) => plate.toUpperCase().replace(/\s/g, '');

interface VehicleFormModalProps {
  visible: boolean;
  /** Vehicle to edit; omit or pass null to add a new one. */
  vehicle?: VehicleResponse | null;
  onClose: () => void;
  onSaved?: () => void;
}

export default function VehicleFormModal({ visible, vehicle, onClose, onSaved }: VehicleFormModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  const { data: existingVehicles = [] } = useUserVehicles();
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const isEditing = !!vehicle;

  const [isSaving, setIsSaving] = useState(false);
  const [vType, setVType] = useState('');
  const [customVType, setCustomVType] = useState('');
  const [brand, setBrand] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [model, setModel] = useState('');
  const [modelError, setModelError] = useState<string | null>(null);
  const [plate, setPlate] = useState('');
  const [plateError, setPlateError] = useState<string | null>(null);
  const [vehicleImage, setVehicleImage] = useState<string | null>(null);

  // Load (or reset) the form every time the modal opens
  useEffect(() => {
    if (!visible) return;
    setPlateError(null);
    setModelError(null);

    if (!vehicle) {
      setVType('');
      setCustomVType('');
      setBrand('');
      setCustomBrand('');
      setModel('');
      setPlate('');
      setVehicleImage(null);
      return;
    }

    const loadedType = normalizeVehicleType(vehicle.vehicleType);
    setVType(loadedType);
    setCustomVType(loadedType === 'Others' ? vehicle.vehicleType || '' : '');

    const matchedBrand = getBrandsForVehicleType(loadedType).find(
      b => b.toLowerCase() === (vehicle.brand || '').toLowerCase()
    );
    setBrand(matchedBrand ?? 'Other');
    setCustomBrand(matchedBrand ? '' : vehicle.brand || '');

    setModel(vehicle.model || '');
    setPlate(vehicle.plateNumber || '');
    setVehicleImage(vehicle.imageUrl || null);
  }, [visible, vehicle]);

  const pickVehicleImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow photo access to upload image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setVehicleImage(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    const finalVType = vType === 'Others' ? customVType : vType;
    const finalBrand = brand === 'Other' ? customBrand : brand;
    const finalModel = formatVehicleModel(model);

    if (!finalVType || !finalBrand || !finalModel || !plate) {
      showError('Missing details', 'Please fill all required fields.');
      return;
    }

    const modelErr = validateVehicleModel(finalModel);
    if (modelErr) {
      setModelError(modelErr);
      return;
    }

    const plateErr = validateLicenseNumber(plate);
    if (plateErr) {
      setPlateError(plateErr);
      return;
    }

    if (!user?.userId) {
      showError('Not signed in', 'Please sign in again and retry.');
      return;
    }

    const isDuplicate = existingVehicles.some(
      v => normalizePlate(v.plateNumber) === normalizePlate(plate) && v.id !== vehicle?.id
    );
    if (isDuplicate) {
      setPlateError('A vehicle with this license plate is already in your list.');
      return;
    }

    setIsSaving(true);
    try {
      let imageUrl: string | undefined;
      if (vehicleImage && !vehicleImage.startsWith('http')) {
        imageUrl = await imageKitService.uploadToImageKit(vehicleImage, `vehicle_${plate}.jpg`);
      } else if (vehicleImage) {
        imageUrl = vehicleImage;
      }

      const data = {
        brand: finalBrand,
        model: finalModel,
        vehicleType: finalVType,
        plateNumber: plate,
        ...(imageUrl ? { imageUrl } : {}),
      };

      if (vehicle) {
        await updateVehicle.mutateAsync({ vehicleId: vehicle.id, data });
        showSuccess('Vehicle updated');
      } else {
        await createVehicle.mutateAsync({ customerId: user.userId, ...data });
        showSuccess('Vehicle added');
      }
      onClose();
      onSaved?.();
    } catch (e: any) {
      const errorMsg: string = e?.message || '';
      if (errorMsg.includes('vehicles_plate_number_key') || errorMsg.includes('duplicate key value')) {
        setPlateError('This license plate is already registered in our system.');
      } else {
        showError('Couldn’t save vehicle', errorMsg || undefined);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
          >
            <Ionicons name="close" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title} accessibilityRole="header">
            {isEditing ? 'Edit Vehicle' : 'Add Vehicle'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.form}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <AppDropdown
            label="Vehicle Type"
            placeholder="Select Type"
            value={vType}
            options={vehicleTypes}
            onSelect={val => {
              setVType(val);
              setBrand('');
              if (val !== 'Others') setCustomVType('');
            }}
          />

          {vType === 'Others' && (
            <AppInput
              label="Custom Vehicle Type"
              placeholder="e.g. Electric Scooter"
              value={customVType}
              onChangeText={setCustomVType}
            />
          )}

          <AppDropdown
            label="Brand"
            placeholder={!vType ? 'Select vehicle type first' : 'Select Brand'}
            value={brand}
            options={getBrandsForVehicleType(vType)}
            disabled={!vType}
            onDisabledPress={() => showError('Select a vehicle type first')}
            onSelect={val => {
              setBrand(val);
              if (val !== 'Other') setCustomBrand('');
            }}
          />

          {brand === 'Other' && (
            <AppInput
              label="Custom Brand"
              placeholder="e.g. Tesla"
              value={customBrand}
              onChangeText={setCustomBrand}
            />
          )}

          <AppInput
            label="Model"
            placeholder="e.g. Civic"
            value={model}
            onChangeText={text => {
              const formatted = formatVehicleModel(text);
              setModel(formatted);
              if (modelError) setModelError(validateVehicleModel(formatted));
            }}
            error={modelError || undefined}
          />

          <AppInput
            label="Vehicle Plate Number"
            placeholder="e.g. CAB-1234"
            value={plate}
            onChangeText={text => {
              const formatted = formatLicenseNumber(text);
              setPlate(formatted);
              if (plateError) setPlateError(validateLicenseNumber(formatted));
            }}
            maxLength={10}
            autoCapitalize="characters"
            error={plateError || undefined}
          />

          <TouchableOpacity
            style={styles.imagePlaceholder}
            onPress={pickVehicleImage}
            accessibilityRole="button"
            accessibilityLabel={vehicleImage ? 'Change vehicle image' : 'Upload vehicle image'}
          >
            {vehicleImage ? (
              <Image source={{ uri: vehicleImage }} style={styles.uploadedImage} />
            ) : (
              <>
                <Ionicons name="camera-outline" size={40} color={colors.textMuted} />
                <Text style={styles.imagePlaceholderText}>Upload Vehicle Image</Text>
              </>
            )}
          </TouchableOpacity>

          <AppButton
            label={isEditing ? 'Update Vehicle' : 'Add Vehicle'}
            onPress={handleSave}
            loading={isSaving}
            disabled={isSaving}
            style={styles.saveBtn}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

const makeStyles = makeThemedStyles(({ colors }) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  headerSpacer: {
    width: 28,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  form: {
    padding: 20,
  },
  imagePlaceholder: {
    width: '100%',
    height: 150,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    overflow: 'hidden',
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  imagePlaceholderText: {
    marginTop: 8,
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '600',
  },
  saveBtn: {
    marginTop: 10,
    marginBottom: 40,
  },
}));
