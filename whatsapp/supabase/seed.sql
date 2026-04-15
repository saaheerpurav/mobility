-- Demo seed data for Sentient Mobility Grid WhatsApp bot.
-- Safe to run multiple times.

begin;

-- Zones used by prompts like:
-- "Is MG Road safe?" and "Check risk in zone_21"
insert into public.zones (
  id,
  zone_id,
  name,
  risk_score,
  trend,
  reasons,
  lighting_score,
  traffic_level,
  latitude,
  longitude,
  updated_at
)
values
  (
    'zone_21',
    'zone_21',
    'MG Road',
    78,
    'Increasing',
    array['Low lighting', 'Traffic surge'],
    42,
    83,
    12.9756,
    77.6050,
    now()
  ),
  (
    'zone_22',
    'zone_22',
    'Indiranagar',
    32,
    'Stable',
    array['Moderate traffic', 'Good patrol coverage'],
    75,
    45,
    12.9784,
    77.6408,
    now()
  ),
  (
    'zone_23',
    'zone_23',
    'Ulsoor',
    55,
    'Increasing',
    array['Construction bottleneck', 'Peak-hour congestion'],
    58,
    67,
    12.9847,
    77.6190,
    now()
  )
on conflict (id) do update
set
  zone_id = excluded.zone_id,
  name = excluded.name,
  risk_score = excluded.risk_score,
  trend = excluded.trend,
  reasons = excluded.reasons,
  lighting_score = excluded.lighting_score,
  traffic_level = excluded.traffic_level,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  updated_at = now();

-- Extended Bangalore zones
insert into public.zones (id, zone_id, name, risk_score, trend, reasons, lighting_score, traffic_level, latitude, longitude, updated_at)
values
  ('zone_24', 'zone_24', 'Yelahanka', 45, 'Stable',      array['Moderate traffic', 'Adequate street lighting'],          65, 50, 13.1007, 77.5963, now()),
  ('zone_25', 'zone_25', 'Koramangala', 62, 'Increasing', array['High nightlife footfall', 'Late-night activity'],        55, 72, 12.9352, 77.6245, now()),
  ('zone_26', 'zone_26', 'Whitefield', 38, 'Decreasing',  array['Improved patrolling', 'Good infrastructure'],            78, 40, 12.9698, 77.7500, now()),
  ('zone_27', 'zone_27', 'Marathahalli', 70, 'Increasing',array['Traffic bottleneck', 'Poor signal compliance'],          48, 85, 12.9591, 77.6974, now()),
  ('zone_28', 'zone_28', 'Electronic City', 33, 'Stable', array['Tech park zone', 'Active security presence'],            80, 38, 12.8458, 77.6603, now()),
  ('zone_29', 'zone_29', 'Jayanagar', 28, 'Decreasing',   array['Residential calm', 'Good lighting coverage'],            82, 32, 12.9250, 77.5938, now()),
  ('zone_30', 'zone_30', 'BTM Layout', 58, 'Increasing',  array['Congested lanes', 'Rapid construction activity'],        52, 68, 12.9166, 77.6101, now()),
  ('zone_31', 'zone_31', 'HSR Layout', 40, 'Stable',      array['Planned layout', 'Moderate traffic density'],            70, 45, 12.9081, 77.6476, now()),
  ('zone_32', 'zone_32', 'Bannerghatta Road', 65, 'Increasing', array['Highway merge congestion', 'Low lighting at stretches'], 44, 78, 12.8900, 77.5970, now()),
  ('zone_33', 'zone_33', 'Hebbal', 55, 'Stable',          array['Flyover traffic merge', 'Moderate pedestrian activity'], 60, 65, 13.0350, 77.5970, now()),
  ('zone_34', 'zone_34', 'Rajajinagar', 48, 'Stable',     array['Commercial zone', 'Moderate crowd density'],             63, 55, 12.9897, 77.5538, now()),
  ('zone_35', 'zone_35', 'Malleshwaram', 35, 'Decreasing',array['Heritage zone', 'Strong community watch'],               74, 38, 13.0035, 77.5710, now()),
  ('zone_36', 'zone_36', 'Yeshwanthpur', 60, 'Increasing',array['Industrial zone traffic', 'Poor footpath access'],       50, 75, 13.0200, 77.5500, now()),
  ('zone_37', 'zone_37', 'Banashankari', 42, 'Stable',    array['Residential area', 'Adequate lighting'],                 68, 48, 12.9255, 77.5468, now()),
  ('zone_38', 'zone_38', 'JP Nagar', 37, 'Stable',        array['Well-planned roads', 'Active policing'],                 72, 42, 12.9063, 77.5857, now()),
  ('zone_39', 'zone_39', 'Nagarbhavi', 50, 'Stable',      array['University zone traffic', 'Moderate risk evenings'],     60, 55, 12.9600, 77.5100, now()),
  ('zone_40', 'zone_40', 'Kengeri', 55, 'Increasing',     array['Outskirts connectivity issues', 'Low patrol coverage'],  48, 60, 12.9050, 77.4820, now()),
  ('zone_41', 'zone_41', 'Vijayanagar', 44, 'Stable',     array['Moderate commercial activity', 'Decent lighting'],       65, 50, 12.9710, 77.5270, now()),
  ('zone_42', 'zone_42', 'RT Nagar', 52, 'Increasing',    array['Dense population', 'Unregulated parking blocks lanes'],  57, 63, 13.0215, 77.5946, now()),
  ('zone_43', 'zone_43', 'Kammanahalli', 58, 'Increasing',array['Narrow roads', 'Night-time safety concerns'],            50, 70, 13.0100, 77.6450, now()),
  ('zone_44', 'zone_44', 'CV Raman Nagar', 46, 'Stable',  array['Army cantonment proximity', 'Controlled access zones'],  67, 50, 12.9850, 77.6600, now()),
  ('zone_45', 'zone_45', 'KR Puram', 68, 'Increasing',    array['Railway junction congestion', 'Flooding risk in rains'], 45, 80, 13.0100, 77.6950, now()),
  ('zone_46', 'zone_46', 'Sarjapur Road', 60, 'Increasing',array['IT corridor traffic', 'Under-construction diversions'],  52, 75, 12.9100, 77.6800, now()),
  ('zone_47', 'zone_47', 'Domlur', 43, 'Stable',          array['Embassy zone', 'Active surveillance'],                   70, 47, 12.9600, 77.6380, now()),
  ('zone_48', 'zone_48', 'Old Airport Road', 55, 'Stable',array['Commercial stretch', 'Mixed traffic'],                   58, 65, 12.9700, 77.6550, now()),
  ('zone_49', 'zone_49', 'Hennur', 50, 'Increasing',      array['Rapid development', 'Infrastructure lag'],               60, 58, 13.0500, 77.6400, now()),
  ('zone_50', 'zone_50', 'Thanisandra', 52, 'Increasing',  array['Apartment cluster growth', 'Road quality issues'],      55, 62, 13.0650, 77.6300, now())
on conflict (id) do update
set
  zone_id = excluded.zone_id,
  name = excluded.name,
  risk_score = excluded.risk_score,
  trend = excluded.trend,
  reasons = excluded.reasons,
  lighting_score = excluded.lighting_score,
  traffic_level = excluded.traffic_level,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  updated_at = now();

-- Remove old demo routes so this file stays idempotent.
delete from public.routes
where
  (origin ilike '%MG Road%' and destination ilike '%Indiranagar%')
  or (origin ilike '%Indiranagar%' and destination ilike '%MG Road%');

-- Route options used by:
-- "Safe route from MG Road to Indiranagar"
insert into public.routes (
  name,
  route_name,
  origin,
  destination,
  eta_minutes,
  risk_score,
  reason,
  lighting_score
)
values
  (
    'Route A',
    'Route A',
    'MG Road',
    'Indiranagar',
    12,
    61,
    'Fastest but higher pedestrian conflict near intersections.',
    56
  ),
  (
    'Route B',
    'Route B',
    'MG Road',
    'Indiranagar',
    14,
    28,
    'Safer due to better lighting and monitored junctions.',
    81
  ),
  (
    'Route C',
    'Route C',
    'MG Road',
    'Indiranagar',
    17,
    22,
    'Lowest risk profile with calmer traffic flow.',
    86
  );

-- Remove old demo events and insert fresh high/medium alerts.
delete from public.events
where
  zone_id in ('zone_21', 'zone_22', 'zone_23')
  and event_type in ('traffic_spike', 'lighting_failure', 'incident_report');

insert into public.events (
  zone_id,
  risk_score,
  event_type,
  message,
  created_at
)
values
  (
    'zone_21',
    84,
    'lighting_failure',
    'Street lights failed on MG Road eastbound section.',
    now() - interval '6 minutes'
  ),
  (
    'zone_21',
    79,
    'traffic_spike',
    'Unexpected traffic surge near Trinity Circle.',
    now() - interval '3 minutes'
  ),
  (
    'zone_23',
    58,
    'incident_report',
    'Minor collision cleared, residual slowdown expected.',
    now() - interval '1 minute'
  );

commit;
