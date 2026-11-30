import SwiftUI

struct EmptyStateView: View {
    let openCount: Int
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let lift: CGFloat = reduceMotion ? 0 : -4
        return VStack(spacing: 6) {
            Image(systemName: "tray")
                .font(.system(size: 28, weight: .light))
                .foregroundStyle(.secondary)
                .padding(.bottom, 6)
                .keyframeAnimator(initialValue: CGFloat(0), trigger: openCount) { view, y in
                    view.offset(y: y)
                } keyframes: { _ in
                    SpringKeyframe(lift, duration: 0.16, spring: .snappy)
                    SpringKeyframe(0, duration: 0.3, spring: .bouncy)
                }
                .accessibilityHidden(true)
            Text("Nothing here yet")
                .font(.system(size: 13, weight: .medium))
            Text("Take a screenshot and it lands here.")
                .font(.system(size: 12))
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 22)
        .padding(.bottom, 30)
        .accessibilityElement(children: .combine)
    }
}
