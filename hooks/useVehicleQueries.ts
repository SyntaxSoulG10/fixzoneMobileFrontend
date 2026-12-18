import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { vehicleService, VehicleCreateRequest } from '../services/vehicleService';
import { queryKeys } from '../services/queryKeys';
import { useAuth } from '../context/auth_context';

/** The signed-in customer's vehicles. */
export function useUserVehicles() {
  const { user } = useAuth();
  const userId = user?.userId;
  return useQuery({
    queryKey: queryKeys.vehicles.byUser(userId ?? ''),
    queryFn: () => vehicleService.getVehiclesByUser(userId!),
    enabled: !!userId,
  });
}

export function useVehicle(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicles.detail(vehicleId ?? ''),
    queryFn: () => vehicleService.getVehicleById(vehicleId!),
    enabled: !!vehicleId,
  });
}

function useInvalidateVehicles() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all }), [queryClient]);
}

export function useCreateVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: (data: VehicleCreateRequest) => vehicleService.createVehicle(data),
    onSuccess: invalidate,
  });
}

export function useUpdateVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: ({ vehicleId, data }: { vehicleId: string; data: Partial<VehicleCreateRequest> }) =>
      vehicleService.updateVehicle(vehicleId, data),
    onSuccess: invalidate,
  });
}

export function useDeleteVehicle() {
  const invalidate = useInvalidateVehicles();
  return useMutation({
    mutationFn: (vehicleId: string) => vehicleService.deleteVehicle(vehicleId),
    onSuccess: invalidate,
  });
}
