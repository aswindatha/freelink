export interface Link {
  id: string;
  user_id: string;
  org_id: string | null;
  domain_id: string | null;
  code: string;
  destination_url: string;
  is_active: boolean;
  expires_at: string | null;
  password_hash: string | null;
  created_at: string;
}

export type PlanId = "free" | "pro" | "team";
export type OrgRole = "owner" | "admin" | "member";

export interface Organization {
  id: string;
  name: string;
  owner_id: string | null;
  plan: PlanId;
  is_personal: boolean;
  created_at: string;
}

export interface OrgMember {
  user_id: string;
  role: OrgRole;
  joined_at: string;
  email: string | null;
}

export interface DomainRecord {
  id: string;
  org_id: string;
  hostname: string;
  status: "pending" | "verified" | "active" | "failed";
  verification_token: string | null;
  is_primary: boolean;
  created_at: string;
}

export interface SubscriptionInfo {
  plan: PlanId;
  status: string | null;
  current_period_end: string | null;
}

export interface CurrentOrg {
  id: string;
  name: string;
  plan: PlanId;
  role: OrgRole;
}

export interface LinkWithClicks extends Link {
  clicks: number;
}

export interface AnalyticsDailyPoint {
  day: string;
  label: string;
  clicks: number;
}

export interface CountryStat {
  country: string;
  clicks: number;
}

export interface DeviceStat {
  device_type: string;
  clicks: number;
}

export interface ReferrerStat {
  domain: string;
  clicks: number;
}

export interface LinkAnalytics {
  total: number;
  daily: AnalyticsDailyPoint[];
  countries: CountryStat[];
  devices: DeviceStat[];
  referrers: ReferrerStat[];
}

export interface AnalyticsPayload {
  total?: number;
  daily?: { day: string; clicks: number }[];
  countries?: CountryStat[];
  devices?: DeviceStat[];
  referrers?: ReferrerStat[];
}
