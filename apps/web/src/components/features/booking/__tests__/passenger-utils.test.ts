import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsUrl,
  composeBookingNotes,
  hasFreeShuttle,
  joinVietnameseFullName,
  splitVietnameseFullName,
} from '../passenger-utils';

describe('passenger-utils', () => {
  it('splits Vietnamese full names cleanly into lastName and firstName', () => {
    expect(splitVietnameseFullName('Nguyễn Văn An')).toEqual({
      lastName: 'Nguyễn',
      firstName: 'Văn An',
    });
    expect(splitVietnameseFullName('  Trần   Bình  ')).toEqual({
      lastName: 'Trần',
      firstName: 'Bình',
    });
    expect(splitVietnameseFullName('An')).toEqual({
      lastName: '',
      firstName: 'An',
    });
    expect(splitVietnameseFullName('   ')).toEqual({
      lastName: '',
      firstName: '',
    });
  });

  it('joins lastName and firstName without stray whitespace', () => {
    expect(joinVietnameseFullName('Nguyễn', 'Văn An')).toBe('Nguyễn Văn An');
    expect(joinVietnameseFullName('', 'An')).toBe('An');
    expect(joinVietnameseFullName(undefined, undefined)).toBe('');
  });

  it('builds deduplicated Google Maps search links', () => {
    expect(buildGoogleMapsUrl('Bến xe Miền Đông', '292 Đinh Bộ Lĩnh, Bình Thạnh')).toBe(
      'https://www.google.com/maps/search/?api=1&query=B%E1%BA%BFn%20xe%20Mi%E1%BB%81n%20%C4%90%C3%B4ng%2C%20292%20%C4%90inh%20B%E1%BB%99%20L%C4%A9nh%2C%20B%C3%ACnh%20Th%E1%BA%A1nh'
    );
    expect(buildGoogleMapsUrl('Bến xe Đà Lạt', 'Bến xe Đà Lạt')).toBe(
      'https://www.google.com/maps/search/?api=1&query=B%E1%BA%BFn%20xe%20%C4%90%C3%A0%20L%E1%BA%A1t'
    );
  });

  it('detects free shuttle pickup/dropoff points from flag or Vietnamese keywords', () => {
    expect(hasFreeShuttle({ location: 'Văn phòng Quận 1', freeShuttle: true })).toBe(true);
    expect(hasFreeShuttle({ location: 'Xe trung chuyển nội thành Đà Lạt' })).toBe(true);
    expect(hasFreeShuttle({ location: 'Bến xe Mỹ Đình', note: 'Hỗ trợ đón tận nơi bán kính 5km' })).toBe(true);
    expect(hasFreeShuttle({ location: 'Bến xe Miền Đông Mới', address: 'TP. Thủ Đức' })).toBe(false);
  });

  it('composes customer notes with optional VAT request and caps at 500 chars', () => {
    expect(
      composeBookingNotes('Có 1 vali lớn', {
        enabled: true,
        companyName: 'Công ty TNHH VeXeViet',
        taxCode: '0312345678',
        email: 'ketoan@vexeviet.vn',
      })
    ).toBe(
      'Có 1 vali lớn\n[Yêu cầu xuất hóa đơn VAT] · Đơn vị: Công ty TNHH VeXeViet · MST: 0312345678 · Email nhận HĐ: ketoan@vexeviet.vn'
    );

    expect(composeBookingNotes('Đón cổng chính', { enabled: false })).toBe('Đón cổng chính');

    const longNote = 'A'.repeat(600);
    expect(composeBookingNotes(longNote).length).toBe(500);
  });
});
