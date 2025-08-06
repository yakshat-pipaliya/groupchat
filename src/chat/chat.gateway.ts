import {
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from '../messages/messages.service';
import { GroupsService } from '../groups/groups.service';

@WebSocketGateway({ cors: true })
export class ChatGateway {
  @WebSocketServer() server: Server;

  private userJoinedGroupsMap: Map<string, Set<string>> = new Map();

  constructor(
    private messagesService: MessagesService,
    private groupsService: GroupsService,
  ) { }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: { groupId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const group = await this.groupsService.getGroupMembers(data.groupId);
      const isMember = group?.members?.some(
        (m: any) => m._id.toString() === data.userId,
      );

      if (!isMember) {
        client.emit('error', {
          message: 'You are not a member of this group.',
        });
        return;
      }

      client.join(data.groupId);

      const groups = this.userJoinedGroupsMap.get(data.userId) || new Set();
      groups.add(data.groupId);
      this.userJoinedGroupsMap.set(data.userId, groups);

      client.emit('joined', {
        groupId: data.groupId,
        message: `Joined group ${data.groupId}.`,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to join group.' });
    }
  }

  @SubscribeMessage('leaveRoom')
  async handleLeaveRoom(
    @MessageBody() data: { groupId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      client.leave(data.groupId);

      const userGroups = this.userJoinedGroupsMap.get(data.userId);
      if (userGroups) {
        userGroups.delete(data.groupId);
        if (userGroups.size === 0) {
          this.userJoinedGroupsMap.delete(data.userId);
        }
      }

      await this.groupsService.leaveGroup(data.groupId, data.userId);

      client.emit('leftRoom', {
        groupId: data.groupId,
        userId: data.userId,
        message: `You left the group.`,
      });

      this.server.emit('userLeft', {
        userId: data.userId,
        message: `User ${data.userId} left the group.`,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to leave group.' });
    }
  }

  @SubscribeMessage('messageSend')
  async handleMessage(
    @MessageBody()
    payload: {
      groupId: string;
      text: string;
      senderId: string;
    },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const userGroups = this.userJoinedGroupsMap.get(payload.senderId);
      if (!userGroups || !userGroups.has(payload.groupId)) {
        client.emit('error', {
          message: 'You must join the group first to send messages.',
        });
        return;
      }

      const group = await this.groupsService.getGroupMembers(payload.groupId);
      const isMember = group?.members?.some(
        (m: any) => m._id.toString() === payload.senderId,
      );

      if (!isMember) {
        client.emit('error', {
          message: 'You are not a member of this group and cannot send messages.',
        });
        return;
      }

      const message = await this.messagesService.createMessage(
        payload.text,
        payload.senderId,
        payload.groupId,
      );

      this.server.emit('receiveMessage', message)
    } catch (error) {
      client.emit('error', { message: 'Failed to send group message.' });
    }
  }

  @SubscribeMessage('privateMessageSend')
  async handlePrivateMessage(
    @MessageBody()
    payload: {
      text: string;
      senderId: string;
      receiverId: string;
    },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const message = await this.messagesService.createPrivateMessage(
        payload.text,
        payload.senderId,
        payload.receiverId,
      );

      this.server.emit('receivePrivateMessage', message);
    } catch (error) {
      client.emit('error', { message: 'Failed to send private message.' });
    }
  }

  @SubscribeMessage('deletePrivateMessage')
  async handleDeletePrivateMessage(
    @MessageBody() data: { messageId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      await this.messagesService.deleteMessage(data.messageId);

      this.server.emit('messagePrivateDeleted', {
        messageId: data.messageId,
        userId: data.userId,
        message: `Message ${data.messageId} deleted by user ${data.userId}.`,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to delete message.' });
    }
  }

  @SubscribeMessage('deleteMessage')
  async handleDeleteMessage(
    @MessageBody() data: { messageId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      await this.messagesService.deleteMessage(data.messageId);

      this.server.emit('messageDeleted', {
        messageId: data.messageId,
        userId: data.userId,
        message: `Message ${data.messageId} deleted by user ${data.userId}.`,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to delete message.' });
    }
  }

  @SubscribeMessage('deleteGroup')
  async handleDeleteGroup(
    @MessageBody() data: { groupId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const group = await this.groupsService.getGroupById(data.groupId);

      if (!group) {
        client.emit('error', { message: 'Group not found.' });
        return;
      }

      if (group.createdBy.toString() !== data.userId) {
        client.emit('error', {
          message: 'Only the group creator can delete this group.',
        });
        return;
      }

      await this.groupsService.deleteGroup(data.groupId);

      this.server.emit('groupDeleted', {
        groupId: data.groupId,
        message: `Group ${data.groupId} deleted by creator.`,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to delete group.' });
    }
  }
}
