import { Controller, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { GroupsService } from './groups.service';

@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post('create')
  create(@Body() body: { name: string; createdBy: string }) {
    return this.groupsService.create(body.name, body.createdBy);
  }

  @Put(':groupId/join/:userId')
  join(@Param('groupId') groupId: string, @Param('userId') userId: string) {
    return this.groupsService.joinGroup(groupId, userId);
  }

  @Put(':groupId/leave/:userId')
  leave(@Param('groupId') groupId: string, @Param('userId') userId: string) {
    return this.groupsService.leaveGroup(groupId, userId);
  }

  @Delete(':groupId')
  delete(@Param('groupId') groupId: string) {
    return this.groupsService.deleteGroup(groupId);
  }
}