"use client";

import { DynamicIcon, dynamicIconImports, type IconName } from "lucide-react/dynamic";

/** Small filled circle (same as the default marker): shown for unknown icon names. */
function StoryPointCircle({ className }: { className: string }) {
    return <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${className}`} />;
}

interface StoryPointIconProps {
    /** Lucide icon name from admin, e.g. "circle-check". */
    name: string;
    /** Text colour class for the icon (theme accent). */
    className?: string;
    /** Background colour class for the circle fallback. */
    circleClassName?: string;
    /** Icon size in px (default 16). */
    size?: number;
}

/**
 * Any lucide icon by name. Only the chosen icons are downloaded (lucide's
 * DynamicIcon); an empty box of the same size holds the space while one
 * loads. Unknown names show the circle.
 */
export default function StoryPointIcon({ name, className = "", circleClassName = "bg-current", size = 16 }: StoryPointIconProps) {
    if (!Object.prototype.hasOwnProperty.call(dynamicIconImports, name)) {
        return <StoryPointCircle className={circleClassName} />;
    }
    return (
        <DynamicIcon
            name={name as IconName}
            size={size}
            strokeWidth={2.25}
            aria-hidden="true"
            className={`shrink-0 ${className}`}
            fallback={() => <span aria-hidden="true" className="block shrink-0" style={{ width: size, height: size }} />}
        />
    );
}
