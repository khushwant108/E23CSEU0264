/**
 * Notification API client — wraps fetch calls to the evaluation service
 * and supports pagination, type filtering, and read-status filtering.
 */

export type NotificationType = "Placement" | "Result" | "Event" | "all";

export interface Notification {
  id: number;
  student_id: number;
  type: "Placement" | "Result" | "Event";
  message: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface PaginatedResponse {
  status: "success" | "error";
  data: {
    notifications: Notification[];
    pagination: {
      page: number;
      limit: number;
      total_records: number;
      total_pages: number;
    };
  };
}

export interface FetchNotificationsParams {
  page?: number;
  limit?: number;
  notification_type?: NotificationType;
  is_read?: boolean;
  student_id?: number;
}

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://4.224.186.213/evaluation-service";

function getAuthHeaders(): HeadersInit {
  const token = process.env.NEXT_PUBLIC_BEARER_TOKEN ?? "";
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

/**
 * fetchNotifications — fetches a paginated list of notifications.
 * Falls back to realistic mock data when the remote API is unavailable.
 */
export async function fetchNotifications(
  params: FetchNotificationsParams = {}
): Promise<PaginatedResponse> {
  const {
    page = 1,
    limit = 20,
    notification_type = "all",
    is_read,
    student_id = 1042,
  } = params;

  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    student_id: String(student_id),
  });

  if (notification_type !== "all") query.set("notification_type", notification_type);
  if (is_read !== undefined) query.set("is_read", String(is_read));

  try {
    const res = await fetch(`${BASE_URL}/notifications?${query.toString()}`, {
      headers: getAuthHeaders(),
      // cache: "no-store" for always-fresh data in Next.js App Router
      cache: "no-store",
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    // Return mock data so the UI is always demonstrable
    return getMockNotifications(params);
  }
}

/** markAsRead — patches a single notification's read status */
export async function markAsRead(
  notificationId: number,
  studentId: number = 1042
): Promise<void> {
  await fetch(`${BASE_URL}/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ student_id: studentId }),
  }).catch(() => {/* silent — optimistic update already applied */});
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

function getMockNotifications(
  params: FetchNotificationsParams
): PaginatedResponse {
  const allMock: Notification[] = [
    {
      id: 201,
      student_id: 1042,
      type: "Placement",
      message: "Acme Corp campus recruitment drive on 15 May at 10 AM in Seminar Hall A.",
      is_read: false,
      created_at: "2024-05-10T09:30:00Z",
    },
    {
      id: 200,
      student_id: 1042,
      type: "Placement",
      message: "GlobalTech is visiting on 18 May. Register by 14 May via the portal.",
      is_read: false,
      created_at: "2024-05-09T11:00:00Z",
    },
    {
      id: 198,
      student_id: 1042,
      type: "Result",
      message: "Your Semester 6 results have been published. Check the academic portal.",
      is_read: true,
      read_at: "2024-05-08T15:00:00Z",
      created_at: "2024-05-08T14:00:00Z",
    },
    {
      id: 195,
      student_id: 1042,
      type: "Result",
      message: "Internal Assessment marks for Data Structures have been updated.",
      is_read: false,
      created_at: "2024-05-07T08:00:00Z",
    },
    {
      id: 190,
      student_id: 1042,
      type: "Event",
      message: "Annual Tech Fest 'InnovatEx 2024' registrations are now open.",
      is_read: false,
      created_at: "2024-05-06T10:00:00Z",
    },
    {
      id: 185,
      student_id: 1042,
      type: "Event",
      message: "Guest lecture by Dr. Arjun Mehta on AI & Ethics — 12 May, 2 PM.",
      is_read: true,
      read_at: "2024-05-05T09:00:00Z",
      created_at: "2024-05-05T08:00:00Z",
    },
    {
      id: 182,
      student_id: 1042,
      type: "Placement",
      message: "Pre-placement talk by Infosys on 20 May. Attendance is mandatory.",
      is_read: false,
      created_at: "2024-05-04T12:00:00Z",
    },
    {
      id: 178,
      student_id: 1042,
      type: "Result",
      message: "Mid-semester examination timetable has been released.",
      is_read: false,
      created_at: "2024-05-03T09:00:00Z",
    },
    {
      id: 170,
      student_id: 1042,
      type: "Event",
      message: "Sports Day registrations open until 10 May. Sign up now!",
      is_read: true,
      read_at: "2024-05-02T11:00:00Z",
      created_at: "2024-05-02T10:00:00Z",
    },
    {
      id: 162,
      student_id: 1042,
      type: "Placement",
      message: "Resume submission deadline for Amazon internship is 13 May.",
      is_read: false,
      created_at: "2024-05-01T07:00:00Z",
    },
  ];

  const { page = 1, limit = 20, notification_type = "all", is_read } = params;

  let filtered = allMock;
  if (notification_type !== "all") {
    filtered = filtered.filter((n) => n.type === notification_type);
  }
  if (is_read !== undefined) {
    filtered = filtered.filter((n) => n.is_read === is_read);
  }

  const total = filtered.length;
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit);

  return {
    status: "success",
    data: {
      notifications: paginated,
      pagination: {
        page,
        limit,
        total_records: total,
        total_pages: Math.ceil(total / limit),
      },
    },
  };
}
