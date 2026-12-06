import * as React from "react";

import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/8bit/avatar";
import { Badge } from "@/components/ui/8bit/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { Separator } from "@/components/ui/8bit/separator";
import "@/components/ui/8bit/styles/retro.css";

export interface LeaderboardPlayer {
  id: string;
  name: string;
  score: number;
  rank?: number;
  isCurrentPlayer?: boolean;
  avatar?: string;
  avatarFallback?: string;
}

export interface LeaderboardProps extends React.ComponentProps<"div"> {
  players: LeaderboardPlayer[];
  maxPlayers?: number;
  showRank?: boolean;
  showAvatar?: boolean;
  className?: string;
  title?: string;
  currentPlayerId?: string;
}

const playerItemVariants = cva(
  "flex items-center justify-between p-3 rounded-lg transition-all duration-200",
  {
    variants: {
      rank: {
        default: "bg-muted/50 hover:bg-muted",
        first: "bg-primary/20 border-2 border-primary hover:bg-primary/30",
        second: "bg-secondary/20 border-2 border-secondary hover:bg-secondary/30",
        third: "bg-accent/20 border-2 border-accent hover:bg-accent/30",
        current: "bg-primary/20 border-2 border-primary hover:bg-primary/30",
      },
    },
    defaultVariants: {
      rank: "default",
    },
  }
);

const rankBadgeVariants = cva(
  "flex items-center justify-center size-8 text-sm font-bold",
  {
    variants: {
      rank: {
        default: "bg-muted text-muted-foreground",
        first: "bg-primary text-primary-foreground",
        second: "bg-secondary text-secondary-foreground",
        third: "bg-accent text-accent-foreground",
        current: "bg-primary text-primary-foreground",
      },
    },
    defaultVariants: {
      rank: "default",
    },
  }
);

function getRankVariant(
  rank: number,
  isCurrentPlayer: boolean
): "default" | "first" | "second" | "third" | "current" {
  if (isCurrentPlayer) return "current";
  if (rank === 1) return "first";
  if (rank === 2) return "second";
  if (rank === 3) return "third";
  return "default";
}

function formatScore(score: number): string {
  return score.toLocaleString();
}

function getRankIcon(rank: number): string {
  switch (rank) {
    case 1:
      return "🥇";
    case 2:
      return "🥈";
    case 3:
      return "🥉";
    default:
      return rank.toString();
  }
}

export function Leaderboard({
  players,
  maxPlayers = 10,
  showRank = true,
  showAvatar = true,
  className,
  title = "LEADERBOARD",
  currentPlayerId,
  ...props
}: LeaderboardProps) {
  // Sort players by score (descending) and assign ranks
  const sortedPlayers = React.useMemo(() => {
    // Sort a copy: sorting `players` itself would reorder the caller's array.
    return [...players]
      .sort((a, b) => b.score - a.score)
      .slice(0, maxPlayers)
      .map((player, index) => ({
        ...player,
        rank: index + 1,
        isCurrentPlayer: currentPlayerId
          ? player.id === currentPlayerId
          : player.isCurrentPlayer,
      }));
  }, [players, maxPlayers, currentPlayerId]);

  return (
    <Card
      data-slot="leaderboard"
      className={className}
      font={"retro"}
      {...props}
    >
      {title && (
        <CardHeader>
          <CardTitle className="text-center">{title}</CardTitle>
        </CardHeader>
      )}

      <CardContent className="space-y-5">
        <ol aria-label={title} className="space-y-2">
          {sortedPlayers.length === 0 ? (
            <li className="text-center py-8 text-muted-foreground">
              <p className="retro text-sm">No players yet</p>
            </li>
          ) : (
            sortedPlayers.map((player) => {
              const rankVariant = getRankVariant(
                player.rank!,
                player.isCurrentPlayer!
              );

              return (
                <li
                  key={player.id}
                  className={cn(
                    playerItemVariants({ rank: rankVariant }),
                    "retro"
                  )}
                  data-rank={player.rank}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {showAvatar && (
                      <Avatar
                        variant="pixel"
                        font="retro"
                        className="size-10 shrink-0"
                      >
                        {player.avatar && (
                          <AvatarImage src={player.avatar} alt={player.name} />
                        )}
                        <AvatarFallback className="retro text-xs">
                          {player.avatarFallback ||
                            player.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    )}

                    {showRank && !showAvatar && (
                      <div
                        className={cn(
                          rankBadgeVariants({ rank: rankVariant }),
                          "shrink-0"
                        )}
                      >
                        <span className="text-xs">
                          {getRankIcon(player.rank!)}
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                        <span
                          className={cn(
                            "font-medium truncate retro text-xs md:text-sm",
                            player.isCurrentPlayer && "text-primary font-bold"
                          )}
                        >
                          {player.name}
                        </span>
                        {player.isCurrentPlayer && (
                          <Badge className="shrink-0 text-[9px]">YOU</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-2">
                    <span
                      className={cn(
                        "font-bold retro text-xs md:text-sm",
                        rankVariant === "first" && "text-yellow-600",
                        rankVariant === "second" && "text-gray-600",
                        rankVariant === "third" && "text-amber-700",
                        player.isCurrentPlayer && "text-primary"
                      )}
                    >
                      {formatScore(player.score)}
                    </span>
                  </div>
                </li>
              );
            })
          )}
        </ol>

        <Separator />

        {sortedPlayers.length > 0 && (
          <div className="mt-4 pt-4">
            <p
              className={cn("text-xs text-muted-foreground text-center retro")}
            >
              Showing top {Math.min(sortedPlayers.length, maxPlayers)} players
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default Leaderboard;
