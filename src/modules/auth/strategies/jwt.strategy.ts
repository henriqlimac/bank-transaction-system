import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../users/users.service';
import * as jwksRsa from 'jwks-rsa';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private usersService: UsersService,
    private configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      issuer: `https://cognito-idp.us-east-1.amazonaws.com/${configService.get('COGNITO_USER_POOL_ID')}`,
      algorithms: ['RS256'],
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${configService.get('AWS_ENDPOINT')}/${configService.get('COGNITO_USER_POOL_ID')}/.well-known/jwks.json`,
      }),
    });
  }

  async validate(payload: any) {
    let user = await this.usersService.getUserByCognitoId(payload.sub);

    if (!user) {
      user = await this.usersService.createUser(payload.sub, payload.username);
    }

    return user;
  }
}
