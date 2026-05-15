import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from '../users/users.module';
import { AccountsModule } from '../accounts/accounts.module';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';

@Module({
  imports: [PassportModule, UsersModule, AccountsModule],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, CognitoIdentityProviderClient],
})
export class AuthModule {}
