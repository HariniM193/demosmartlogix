import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const CARRIERS = '/carrier-service/api/carriers'
const DRIVERS  = '/carrier-service/api/drivers'
const VEHICLES = '/carrier-service/api/vehicles'

export const carrierService = {
  // Carriers
  getAll: (): Promise<AxiosResponse<any>> => apiClient.get(CARRIERS),
  getById: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${CARRIERS}/${id}`),
  getActive: (minWeightKg?: number): Promise<AxiosResponse<any>> =>
    apiClient.get(`${CARRIERS}/active`, { params: minWeightKg ? { minWeightKg } : {} }),
  getByZone: (zone: string): Promise<AxiosResponse<any>> => apiClient.get(`${CARRIERS}/zone/${zone}`),
  // body: CarrierRequest { carrierId, name, contractTermsJson, allowedZonesJson, maxWeightKg }
  create: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(CARRIERS, body),
  update: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${CARRIERS}/${id}`, body),
  // status: CarrierStatus enum string
  updateStatus: (id: string | number, status: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${CARRIERS}/${id}/status`, null, { params: { status } }),
  delete: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${CARRIERS}/${id}`),

  // Drivers
  getAllDrivers: (): Promise<AxiosResponse<any>> => apiClient.get(DRIVERS),
  getDriver: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${DRIVERS}/${id}`),
  getAvailableDrivers: (): Promise<AxiosResponse<any>> => apiClient.get(`${DRIVERS}/available`),
  // body: DriverRequest { driverId, userId, licenseNumber, phone, shiftScheduleJson?, maxDailyHours }
  createDriver: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(DRIVERS, body),
  updateDriver: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${DRIVERS}/${id}`, body),
  updateDriverStatus: (id: string | number, status: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${DRIVERS}/${id}/status`, null, { params: { status } }),
  deleteDriver: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${DRIVERS}/${id}`),

  // Vehicles
  getAllVehicles: (): Promise<AxiosResponse<any>> => apiClient.get(VEHICLES),
  getAvailableVehicles: (minCapacityKg?: number): Promise<AxiosResponse<any>> =>
    apiClient.get(`${VEHICLES}/available`, { params: minCapacityKg ? { minCapacityKg } : {} }),
  // body: VehicleRequest { vehicleId, fleetId?, type, capacityKg, capacityVolumeM3?, registrationNumber }
  createVehicle: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(VEHICLES, body),
  updateVehicle: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${VEHICLES}/${id}`, body),
  updateVehicleStatus: (id: string | number, status: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${VEHICLES}/${id}/status`, null, { params: { status } }),
  deleteVehicle: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${VEHICLES}/${id}`),
}
