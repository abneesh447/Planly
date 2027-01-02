import { createParamDecorator, ExecutionContext, UnauthorizedException } from "@nestjs/common";

// Temporary boundary until Shreyash provides a verified session. Never trust a client user ID.
export function developmentIdentity(authorization?: string, env = process.env) {
  const { NODE_ENV, PLANLY_DEMO_KEY: first, PLANLY_SECOND_KEY: second } = env;
  if (NODE_ENV !== "development" || !first || !second || first === second ||
      first.length < 32 || second.length < 32) return null;
  if (authorization === "Bearer " + first) return "demo-a";
  if (authorization === "Bearer " + second) return "demo-b";
  return null;
}

export const Owner = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  const owner = developmentIdentity(request.headers.authorization);
  if (!owner) throw new UnauthorizedException("A valid development key is required");
  return owner;
});
