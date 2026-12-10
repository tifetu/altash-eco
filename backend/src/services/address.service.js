import { addressRepository } from "../repositories/address.repository.js";

export const addressService = {
  list(userId) {
    return addressRepository.findByUser(userId);
  },
  async create(userId, data) {
    return addressRepository.createForUser(userId, data);
  },
  async update(addressId, userId, data) {
    const existing = await addressRepository.findOwnedAddress(
      addressId,
      userId,
    );
    if (!existing) return null;
    return addressRepository.updateOwnedAddress(addressId, userId, data);
  },
  async remove(addressId, userId) {
    const existing = await addressRepository.findOwnedAddress(
      addressId,
      userId,
    );
    if (!existing) return false;
    await addressRepository.deleteOwnedAddress(addressId);
    return true;
  },
};
