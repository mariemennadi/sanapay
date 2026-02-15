import {
  Controller,
  Get,
  Put,
  Patch,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { UserService } from './user.service';
import { UpdateProfileDto, ChangePasswordDto } from './dto/user.dto';
import { UpdateSecurityDto } from './dto/update-security.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Users')
@Controller('users') // ✅ corrigé (pluriel pour REST)
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /* =====================================================
     GET PROFILE
  ===================================================== */
  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated user profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@Request() req) {
    return this.userService.getProfile(req.user.id);
  }

  /* =====================================================
     UPDATE PROFILE
  ===================================================== */
  @Put('profile')
  @ApiOperation({ summary: 'Update user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfile(
    @Request() req,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(
      req.user.id,
      updateProfileDto,
    );
  }

  /* =====================================================
     CHANGE PASSWORD
  ===================================================== */
  @Put('password')
  @ApiOperation({ summary: 'Change user password' })
  @ApiResponse({ status: 200, description: 'Password changed' })
  @ApiResponse({ status: 400, description: 'Invalid old password' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async changePassword(
    @Request() req,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.userService.changePassword(
      req.user.id,
      changePasswordDto,
    );
  }

  /* =====================================================
     UPDATE SECURITY SETTINGS
  ===================================================== */
  @Patch('security')
  @ApiOperation({ summary: 'Update user security settings' })
  @ApiResponse({ status: 200, description: 'Security updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateSecurity(
    @Request() req,
    @Body() dto: UpdateSecurityDto,
  ) {
    return this.userService.updateSecurity(
      req.user.id,
      dto,
    );
  }
}
