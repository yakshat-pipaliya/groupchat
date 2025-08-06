import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post('register')
  async register(@Body() body: { username: string; }) {
    return this.usersService.register(body.username);
  }

  @Get(':id')
  async findUser(@Param('id') id: string) {
    return this.usersService.findById(id);
  }
}

