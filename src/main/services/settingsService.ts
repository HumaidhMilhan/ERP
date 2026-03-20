import type {
  RestaurantSettings,
  SettingsGetResponse,
  SettingsUpdateRequest,
  SimpleOkResponse
} from '../../shared/ipc';
import { getDatabase } from '../db/database';

function mapSettingsRow(row: any): RestaurantSettings {
  return {
    restaurant_name: row.restaurant_name,
    address: row.address,
    contact_phone: row.contact_phone,
    contact_mobile: row.contact_mobile,
    contact_email: row.contact_email
  };
}

export function getSettings(): SettingsGetResponse {
  try {
    const db = getDatabase();
    const row = db
      .prepare(
        `SELECT restaurant_name, address, contact_phone, contact_mobile, contact_email
         FROM restaurant_settings
         WHERE id = 1`
      )
      .get();

    return { ok: true, settings: mapSettingsRow(row) };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to load settings' };
  }
}

export function updateSettings(req: SettingsUpdateRequest): SimpleOkResponse {
  try {
    const db = getDatabase();
    const update = db.prepare(
      `UPDATE restaurant_settings
       SET restaurant_name = ?, address = ?, contact_phone = ?, contact_mobile = ?, contact_email = ?, updated_at = datetime('now')
       WHERE id = 1`
    );
    update.run(
      req.restaurant_name,
      req.address,
      req.contact_phone,
      req.contact_mobile,
      req.contact_email
    );
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'Failed to update settings' };
  }
}

