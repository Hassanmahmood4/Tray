import Foundation

/// "Just now", "3 minutes ago", "1 hour ago", "Yesterday", "4 days ago", then a date.
enum RelativeTime {
    static func string(for date: Date, now: Date = Date(), calendar: Calendar = .current) -> String {
        let seconds = max(0, now.timeIntervalSince(date))
        if seconds < 60 { return "Just now" }

        let minutes = Int(seconds / 60)
        if minutes < 60 { return minutes == 1 ? "1 minute ago" : "\(minutes) minutes ago" }

        let hours = minutes / 60
        if hours < 12 || calendar.isDate(date, inSameDayAs: now) {
            return hours == 1 ? "1 hour ago" : "\(hours) hours ago"
        }
        if calendar.isDateInYesterday(date) { return "Yesterday" }

        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: calendar.startOfDay(for: now)).day ?? 0
        if days < 7 { return "\(days) days ago" }

        return date.formatted(.dateTime.month(.abbreviated).day())
    }
}
